import {
  Injectable,
  ConflictException,
  BadRequestException,
  NotFoundException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { MetaCapiService } from '../marketing/meta-capi.service';
import {
  InterviewRoundType,
  InterviewMode,
  InterviewStatus,
  ApplicationStatus,
  AuditActionType,
} from '@recruitment/shared';

export interface ScheduleInterviewParams {
  applicationId: string;
  roundType: InterviewRoundType;
  interviewMode: InterviewMode;
  scheduledStart?: string; // ISO String - now optional
  durationMinutes?: number;
  interviewerId: string;
  meetingDetails: string;
  instructions?: string;
  remarks?: string;
  openWhatsApp?: boolean;
  creatorId: string;
}

/**
 * Normalizes any timestamp string into an exact Date object interpreted in Asia/Kolkata (+05:30)
 * if no timezone offset is explicitly provided by the caller.
 */
function parseToISTDate(dateInput: string | Date): Date {
  if (dateInput instanceof Date) return dateInput;
  let str = (dateInput || '').trim();
  if (!str) return new Date(NaN);

  if (!str.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(str)) {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(str)) {
      str = `${str}:00+05:30`;
    } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(str)) {
      str = `${str}+05:30`;
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      str = `${str}T00:00:00+05:30`;
    }
  }
  return new Date(str);
}

@Injectable()
export class InterviewsService implements OnModuleInit {
  private readonly logger = new Logger(InterviewsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly metaCapiService: MetaCapiService,
  ) {}

  async onModuleInit() {
    try {
      const setting = await this.prisma.systemSetting.findUnique({
        where: { key: 'IST_TIMEZONE_MIGRATION_V1' },
      });
      if (!setting) {
        // Automatically shift legacy interview timestamps created before the IST fix by -5 hours 30 minutes
        const updatedCount = await this.prisma.$executeRawUnsafe(`
          UPDATE "Interview"
          SET "scheduledStart" = "scheduledStart" - INTERVAL '5 hours 30 minutes',
              "scheduledEnd" = "scheduledEnd" - INTERVAL '5 hours 30 minutes'
          WHERE "createdAt" < '2026-11-26 10:30:00Z'
            AND "scheduledStart" IS NOT NULL;
        `);
        await this.prisma.systemSetting.create({
          data: {
            key: 'IST_TIMEZONE_MIGRATION_V1',
            value: `COMPLETED_${updatedCount}`,
            description: 'One-time migration to correct legacy interview timestamps to Asia/Kolkata',
          },
        });
        this.logger.log(`Successfully migrated legacy interview timestamps to IST (rows affected: ${updatedCount}).`);
      }
    } catch (err: any) {
      this.logger.warn(`IST timezone migration check skipped or failed: ${err.message}`);
    }
  }

  async scheduleInterview(params: ScheduleInterviewParams) {
    let start: Date | null = null;
    let end: Date | null = null;
    const duration = Math.max(15, Math.min(240, Number(params.durationMinutes) || 45));

    if (params.scheduledStart && params.scheduledStart.trim()) {
      start = parseToISTDate(params.scheduledStart);
      if (isNaN(start.getTime())) {
        throw new BadRequestException('Invalid interview start timestamp. Please pick a valid date and time.');
      }

      // Allow scheduling today / timezone grace window (only block if > 24 hours in the past)
      const pastLimit = new Date(Date.now() - 24 * 60 * 60 * 1000);
      if (start < pastLimit) {
        throw new BadRequestException('Cannot schedule an interview more than 24 hours in the past.');
      }

      end = new Date(start.getTime() + duration * 60 * 1000);
    }

    // Verify Application Exists
    const app = await this.prisma.jobApplication.findUnique({
      where: { id: params.applicationId },
      include: { candidate: true, jobPosition: true },
    });
    if (!app) {
      throw new NotFoundException('Job application not found');
    }

    // Verify Interviewer Exists (defaults to creator or first active admin)
    let targetInterviewerId = params.interviewerId || params.creatorId;
    let interviewer = targetInterviewerId
      ? await this.prisma.adminUser.findUnique({ where: { id: targetInterviewerId } })
      : null;

    if (!interviewer) {
      interviewer = await this.prisma.adminUser.findFirst({
        where: { status: 'ACTIVE' },
      });
    }

    if (!interviewer) {
      throw new NotFoundException('No active administrator or interviewer found');
    }
    targetInterviewerId = interviewer.id;

    // Overlapping allowed: multiple candidates can be booked in the same time slot.
    // Check only if the exact same candidate already has an active interview in this time window.
    if (start && end) {
      const candidateConflict = await this.prisma.interview.findFirst({
        where: {
          applicationId: params.applicationId,
          status: InterviewStatus.SCHEDULED as any,
          scheduledStart: { not: null, lt: end },
          scheduledEnd: { not: null, gt: start },
        },
      });

      if (candidateConflict) {
        throw new ConflictException(
          'Scheduling Conflict: This candidate already has an active interview scheduled during this exact time window.',
        );
      }
    }

    // Atomic schedule creation
    const interview = await this.prisma.$transaction(async (tx) => {
      const newInterview = await tx.interview.create({
        data: {
          applicationId: params.applicationId,
          roundType: params.roundType as any,
          interviewMode: params.interviewMode as any,
          scheduledStart: start,
          scheduledEnd: end,
          durationMinutes: duration,
          meetingDetails: params.meetingDetails || '',
          instructions: params.instructions,
          remarks: params.remarks,
          status: InterviewStatus.SCHEDULED as any,
          assignments: {
            create: {
              interviewerId: targetInterviewerId,
              isLead: true,
            },
          },
        },
        include: {
          assignments: {
            include: { interviewer: { select: { id: true, fullName: true, email: true } } },
          },
          application: {
            include: { candidate: true, jobPosition: true },
          },
        },
      });

      // Update application lifecycle status
      await tx.jobApplication.update({
        where: { id: params.applicationId },
        data: { status: ApplicationStatus.INTERVIEW_SCHEDULED as any },
      });

      await tx.applicationStatusHistory.create({
        data: {
          applicationId: params.applicationId,
          previousStatus: app.status,
          newStatus: ApplicationStatus.INTERVIEW_SCHEDULED as any,
          changedById: params.creatorId,
          reason: start
            ? `Interview scheduled: ${params.roundType} on ${start.toLocaleDateString()}`
            : `Interview round scheduled: ${params.roundType} (Date & Time TBD)`,
        },
      });

      if (params.remarks && params.remarks.trim()) {
        await tx.candidateNote.create({
          data: {
            applicationId: params.applicationId,
            authorId: params.creatorId,
            note: `[Interview Scheduled - ${String(params.roundType).replace(/_/g, " ")}]: ${params.remarks.trim()}`,
          },
        });
      }

      return newInterview;
    });

    await this.auditService.log({
      actorId: params.creatorId,
      action: AuditActionType.INTERVIEW_SCHEDULED,
      entityType: 'Interview',
      entityId: interview.id,
      afterSnapshot: {
        applicationId: params.applicationId,
        candidateName: app.candidate.fullName,
        interviewerName: interviewer.fullName,
        scheduledStart: start ? start.toISOString() : null,
        remarks: params.remarks,
      },
    });

    // Auto-fire Meta CAPI Schedule event non-blocking
    void this.metaCapiService
      .fireCrmStatusEvent(params.applicationId, ApplicationStatus.INTERVIEW_SCHEDULED)
      .catch((err) => {
        this.logger.warn(`Non-blocking Meta CAPI Schedule dispatch error: ${err?.message || err}`);
      });

    return interview;
  }

  async rescheduleInterview(
    id: string,
    newStartIso: string,
    durationMinutes?: number,
    rescheduledById?: string,
    reason?: string,
    meetingDetails?: string,
    remarks?: string,
  ) {
    const existing = await this.prisma.interview.findUnique({
      where: { id },
      include: { assignments: true, application: { include: { candidate: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Interview not found');
    }

    const start = parseToISTDate(newStartIso);
    if (isNaN(start.getTime())) {
      throw new BadRequestException('Invalid rescheduled start timestamp.');
    }
    const pastLimit = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if (start < pastLimit) {
      throw new BadRequestException('Rescheduled date cannot be more than 24 hours in the past.');
    }
    const duration = durationMinutes || existing.durationMinutes;
    const end = new Date(start.getTime() + duration * 60 * 1000);

    const dataToUpdate: any = {
      scheduledStart: start,
      scheduledEnd: end,
      durationMinutes: duration,
      status: InterviewStatus.SCHEDULED as any,
    };
    if (meetingDetails !== undefined) {
      dataToUpdate.meetingDetails = meetingDetails;
    }
    if (remarks !== undefined) {
      dataToUpdate.remarks = remarks;
    }

    const updated = await this.prisma.interview.update({
      where: { id },
      data: dataToUpdate,
    });

    if (rescheduledById) {
      await this.auditService.log({
        actorId: rescheduledById,
        action: AuditActionType.INTERVIEW_RESCHEDULED,
        entityType: 'Interview',
        entityId: id,
        beforeSnapshot: { scheduledStart: existing.scheduledStart },
        afterSnapshot: { scheduledStart: start, reason },
      });
    }

    return updated;
  }

  async cancelInterview(id: string, reason: string, cancelledById: string) {
    const existing = await this.prisma.interview.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Interview not found');
    }

    const updated = await this.prisma.interview.update({
      where: { id },
      data: {
        status: InterviewStatus.CANCELLED as any,
        cancellationReason: reason,
      },
    });

    await this.auditService.log({
      actorId: cancelledById,
      action: AuditActionType.INTERVIEW_CANCELLED,
      entityType: 'Interview',
      entityId: id,
      afterSnapshot: { status: 'CANCELLED', reason },
    });

    return updated;
  }

  async getCalendarInterviews(startDate: string, endDate: string, interviewerId?: string) {
    const where: any = {
      scheduledStart: {
        gte: new Date(startDate),
        lte: new Date(endDate),
      },
    };

    if (interviewerId) {
      where.assignments = { some: { interviewerId } };
    }

    return this.prisma.interview.findMany({
      where,
      orderBy: { scheduledStart: 'asc' },
      include: {
        application: {
          include: {
            candidate: { select: { fullName: true, email: true, mobileNumber: true } },
            jobPosition: { select: { title: true, department: true } },
          },
        },
        assignments: {
          include: { interviewer: { select: { id: true, fullName: true, email: true } } },
        },
      },
    });
  }

  async findAllInterviews(query: {
    page?: number;
    limit?: number;
    date?: string;
    startDate?: string;
    endDate?: string;
    status?: string;
    search?: string;
    interviewerId?: string;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.status && query.status.trim() && query.status.trim() !== 'ALL') {
      where.status = query.status.trim() as any;
    }

    if (query.interviewerId && query.interviewerId.trim()) {
      where.assignments = { some: { interviewerId: query.interviewerId.trim() } };
    }

    // Date filtering: specific date or custom range (strictly in IST Asia/Kolkata)
    if (query.startDate || query.endDate) {
      where.scheduledStart = {};
      if (query.startDate) {
        where.scheduledStart.gte = parseToISTDate(query.startDate);
      }
      if (query.endDate) {
        where.scheduledStart.lte = parseToISTDate(query.endDate);
      }
    } else if (query.date && query.date.trim()) {
      const dateStr = query.date.trim();
      const dayStart = parseToISTDate(`${dateStr}T00:00:00`);
      const dayEnd = parseToISTDate(`${dateStr}T23:59:59.999`);
      if (!isNaN(dayStart.getTime()) && !isNaN(dayEnd.getTime())) {
        where.scheduledStart = {
          gte: dayStart,
          lte: dayEnd,
        };
      }
    }

    // Text search across candidate details, remarks, and venue
    if (query.search && query.search.trim()) {
      const term = query.search.trim();
      where.OR = [
        { application: { candidate: { fullName: { contains: term, mode: 'insensitive' } } } },
        { application: { candidate: { email: { contains: term, mode: 'insensitive' } } } },
        { application: { candidate: { mobileNumber: { contains: term } } } },
        { application: { candidate: { whatsappNumber: { contains: term } } } },
        { application: { applicationCode: { contains: term, mode: 'insensitive' } } },
        { remarks: { contains: term, mode: 'insensitive' } },
        { meetingDetails: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [total, data] = await Promise.all([
      this.prisma.interview.count({ where }),
      this.prisma.interview.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scheduledStart: 'desc' },
        include: {
          application: {
            include: {
              candidate: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  mobileNumber: true,
                  whatsappNumber: true,
                  gender: true,
                  profilePhotoDocId: true,
                },
              },
              jobPosition: {
                select: {
                  id: true,
                  title: true,
                  department: true,
                },
              },
            },
          },
          assignments: {
            include: {
              interviewer: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                },
              },
            },
          },
        },
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
