import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PartialLeadCaptureDto, PartialLeadStatus } from '@recruitment/shared';

const STEP_LABELS: Record<number, string> = {
  1: 'Number',
  2: 'Name',
  3: 'Email',
  4: 'Personal',
  5: 'Education',
  6: 'Upload',
};

function normalizeIndianPhone(raw?: string): string {
  if (!raw) return '';
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

@Injectable()
export class PartialLeadsService {
  private readonly logger = new Logger(PartialLeadsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async capturePartialLead(
    dto: PartialLeadCaptureDto,
    meta: { ip?: string; ua?: string },
  ) {
    const cleanPhone = normalizeIndianPhone(dto?.whatsappNumber);
    if (cleanPhone.length !== 10) {
      return { captured: false, reason: 'invalid_phone' };
    }

    const incomingStep = Math.min(6, Math.max(1, Number(dto.lastStepReached) || 1));
    const cleanFullName = dto.fullName?.trim() || undefined;
    const cleanEmail = dto.email?.trim().toLowerCase() || undefined;
    const cleanDob = dto.dateOfBirth?.trim() || undefined;
    const cleanGender = dto.gender?.trim() || undefined;
    const cleanDegree = dto.degreeName?.trim() || undefined;
    const cleanInstitution = dto.institutionName?.trim() || undefined;
    const cleanPassingYear =
      dto.passingYear && Number.isFinite(Number(dto.passingYear))
        ? Number(dto.passingYear)
        : undefined;

    // Check if candidate already has a submitted full application under this number
    const existingApp = await this.prisma.jobApplication.findFirst({
      where: {
        candidate: {
          OR: [{ whatsappNumber: cleanPhone }, { mobileNumber: cleanPhone }],
        },
      },
      select: { id: true, applicationCode: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });

    const existingLead = await this.prisma.partialLead.findUnique({
      where: { whatsappNumber: cleanPhone },
    });

    if (existingApp) {
      if (existingLead && existingLead.status !== ('CONVERTED' as any)) {
        await this.prisma.partialLead.update({
          where: { id: existingLead.id },
          data: {
            status: PartialLeadStatus.CONVERTED as any,
            convertedApplicationId: existingApp.id,
            convertedApplicationCode: existingApp.applicationCode,
            convertedAt: existingApp.createdAt,
            lastStepReached: 6,
            lastStepLabel: 'Submitted',
          },
        });
      }
      return { captured: false, alreadyApplied: true };
    }

    const nextStep = Math.max(existingLead?.lastStepReached || 1, incomingStep);
    const nextStepLabel =
      existingLead && existingLead.lastStepReached > incomingStep
        ? existingLead.lastStepLabel
        : dto.lastStepLabel?.trim() || STEP_LABELS[nextStep] || 'Number';

    const record = await this.prisma.partialLead.upsert({
      where: { whatsappNumber: cleanPhone },
      create: {
        whatsappNumber: cleanPhone,
        fullName: cleanFullName || null,
        email: cleanEmail || null,
        dateOfBirth: cleanDob || null,
        gender: cleanGender || null,
        degreeName: cleanDegree || null,
        institutionName: cleanInstitution || null,
        passingYear: cleanPassingYear ?? null,
        lastStepReached: nextStep,
        lastStepLabel: nextStepLabel,
        status: PartialLeadStatus.DROPPED_OFF as any,
        utmSource: dto.utmSource?.trim() || null,
        utmMedium: dto.utmMedium?.trim() || null,
        utmCampaign: dto.utmCampaign?.trim() || null,
        utmContent: dto.utmContent?.trim() || null,
        utmTerm: dto.utmTerm?.trim() || null,
        fbclid: dto.fbclid?.trim() || null,
        landingUrl: dto.landingUrl?.trim() || null,
        clientIp: meta.ip || null,
        clientUserAgent: meta.ua || null,
      },
      update: {
        ...(cleanFullName ? { fullName: cleanFullName } : {}),
        ...(cleanEmail ? { email: cleanEmail } : {}),
        ...(cleanDob ? { dateOfBirth: cleanDob } : {}),
        ...(cleanGender ? { gender: cleanGender } : {}),
        ...(cleanDegree ? { degreeName: cleanDegree } : {}),
        ...(cleanInstitution ? { institutionName: cleanInstitution } : {}),
        ...(cleanPassingYear !== undefined ? { passingYear: cleanPassingYear } : {}),
        lastStepReached: nextStep,
        lastStepLabel: nextStepLabel,
        ...(dto.utmSource?.trim() && !existingLead?.utmSource
          ? { utmSource: dto.utmSource.trim() }
          : {}),
        ...(dto.utmMedium?.trim() && !existingLead?.utmMedium
          ? { utmMedium: dto.utmMedium.trim() }
          : {}),
        ...(dto.utmCampaign?.trim() && !existingLead?.utmCampaign
          ? { utmCampaign: dto.utmCampaign.trim() }
          : {}),
        ...(dto.utmContent?.trim() && !existingLead?.utmContent
          ? { utmContent: dto.utmContent.trim() }
          : {}),
        ...(dto.utmTerm?.trim() && !existingLead?.utmTerm
          ? { utmTerm: dto.utmTerm.trim() }
          : {}),
        ...(dto.fbclid?.trim() && !existingLead?.fbclid
          ? { fbclid: dto.fbclid.trim() }
          : {}),
        ...(dto.landingUrl?.trim() && !existingLead?.landingUrl
          ? { landingUrl: dto.landingUrl.trim() }
          : {}),
        ...(meta.ip ? { clientIp: meta.ip } : {}),
        ...(meta.ua ? { clientUserAgent: meta.ua } : {}),
      },
    });

    return {
      captured: true,
      id: record.id,
      lastStepReached: record.lastStepReached,
    };
  }

  private buildWhereClause(filters: {
    search?: string;
    status?: string;
    step?: number;
  }) {
    const where: any = {};

    if (filters.status && filters.status !== 'ALL') {
      where.status = filters.status;
    }

    if (filters.step && Number.isFinite(Number(filters.step))) {
      where.lastStepReached = Number(filters.step);
    }

    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim();
      where.OR = [
        { whatsappNumber: { contains: q, mode: 'insensitive' } },
        { fullName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { institutionName: { contains: q, mode: 'insensitive' } },
        { utmCampaign: { contains: q, mode: 'insensitive' } },
        { utmSource: { contains: q, mode: 'insensitive' } },
        { notes: { contains: q, mode: 'insensitive' } },
      ];
    }

    return where;
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    step?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 25));
    const skip = (page - 1) * limit;
    const where = this.buildWhereClause(query);

    const [rows, total, statusGroups, stepGroups] = await Promise.all([
      this.prisma.partialLead.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.partialLead.count({ where }),
      this.prisma.partialLead.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.partialLead.groupBy({
        by: ['lastStepReached'],
        where: { status: { not: PartialLeadStatus.CONVERTED as any } },
        _count: { _all: true },
      }),
    ]);

    const statusCounts: Record<string, number> = {
      DROPPED_OFF: 0,
      CONTACTED: 0,
      CONVERTED: 0,
      NOT_INTERESTED: 0,
    };
    let overallTotal = 0;
    for (const grp of statusGroups) {
      statusCounts[grp.status] = grp._count._all;
      overallTotal += grp._count._all;
    }

    const byStep: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (const grp of stepGroups) {
      if (grp.lastStepReached >= 1 && grp.lastStepReached <= 6) {
        byStep[grp.lastStepReached] = grp._count._all;
      }
    }

    return {
      data: rows,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        total: overallTotal,
        droppedOff: statusCounts.DROPPED_OFF,
        contacted: statusCounts.CONTACTED,
        converted: statusCounts.CONVERTED,
        notInterested: statusCounts.NOT_INTERESTED,
        byStep,
      },
    };
  }

  async updateLead(
    id: string,
    payload: { status?: PartialLeadStatus; notes?: string },
  ) {
    const existing = await this.prisma.partialLead.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Partial lead not found.');
    }

    const data: any = {};
    if (payload.status && Object.values(PartialLeadStatus).includes(payload.status)) {
      data.status = payload.status;
    }
    if (payload.notes !== undefined) {
      data.notes = payload.notes.trim() || null;
    }

    return this.prisma.partialLead.update({
      where: { id },
      data,
    });
  }

  async deleteLead(id: string) {
    const existing = await this.prisma.partialLead.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Partial lead not found.');
    }
    await this.prisma.partialLead.delete({ where: { id } });
    return { deleted: true, id };
  }

  async bulkDelete(ids: string[]) {
    if (!Array.isArray(ids) || ids.length === 0) {
      return { deletedCount: 0 };
    }
    const res = await this.prisma.partialLead.deleteMany({
      where: { id: { in: ids } },
    });
    return { deletedCount: res.count };
  }

  async exportCsv(query: { search?: string; status?: string; step?: number }): Promise<string> {
    const where = this.buildWhereClause(query);
    const rows = await this.prisma.partialLead.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      take: 5000,
    });

    const headers = [
      'WhatsApp Number',
      'Full Name',
      'Email',
      'DOB',
      'Gender',
      'Degree',
      'College / University',
      'Passing Year',
      'Last Step Reached',
      'Status',
      'Application ID',
      'UTM Source',
      'UTM Medium',
      'UTM Campaign',
      'Notes',
      'First Captured At',
      'Last Updated At',
    ];

    const lines = [headers.map(escapeCsvCell).join(',')];
    for (const r of rows) {
      lines.push(
        [
          `+91 ${r.whatsappNumber}`,
          r.fullName || '',
          r.email || '',
          r.dateOfBirth || '',
          r.gender || '',
          r.degreeName || '',
          r.institutionName || '',
          r.passingYear ?? '',
          `Step ${r.lastStepReached} (${r.lastStepLabel})`,
          r.status,
          r.convertedApplicationCode || '',
          r.utmSource || '',
          r.utmMedium || '',
          r.utmCampaign || '',
          r.notes || '',
          r.createdAt.toISOString(),
          r.updatedAt.toISOString(),
        ]
          .map(escapeCsvCell)
          .join(','),
      );
    }

    return lines.join('\r\n');
  }
}
