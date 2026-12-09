"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, getApiBaseUrl, getStoredToken } from "@/lib/api";
import { PartialLeadStatus } from "@recruitment/shared";
import {
  Phone,
  PhoneMissed,
  MessageCircle,
  Search,
  Download,
  RefreshCw,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  CheckCircle2,
  Clock,
  ExternalLink,
  StickyNote,
  X,
  Check,
  UserCheck,
  Ban,
  Filter,
} from "lucide-react";

interface PartialLeadRecord {
  id: string;
  whatsappNumber: string;
  fullName: string | null;
  email: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  degreeName: string | null;
  institutionName: string | null;
  passingYear: number | null;
  lastStepReached: number;
  lastStepLabel: string;
  status: PartialLeadStatus;
  notes: string | null;
  convertedApplicationId: string | null;
  convertedApplicationCode: string | null;
  convertedAt: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  fbclid: string | null;
  createdAt: string;
  updatedAt: string;
}

interface PartialLeadsResponse {
  data: PartialLeadRecord[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  summary: {
    total: number;
    droppedOff: number;
    contacted: number;
    converted: number;
    notInterested: number;
    byStep: Record<number, number>;
  };
}

const STEP_META: Array<{ step: number; label: string; badgeClass: string }> = [
  { step: 1, label: "Number", badgeClass: "bg-blue-50 text-blue-700 border-blue-200" },
  { step: 2, label: "Name", badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  { step: 3, label: "Email", badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { step: 4, label: "Personal", badgeClass: "bg-purple-50 text-purple-700 border-purple-200" },
  { step: 5, label: "Education", badgeClass: "bg-sky-50 text-sky-700 border-sky-200" },
  { step: 6, label: "Upload", badgeClass: "bg-amber-50 text-amber-700 border-amber-200" },
];

const STATUS_OPTIONS: Array<{
  value: PartialLeadStatus;
  label: string;
  className: string;
}> = [
  {
    value: PartialLeadStatus.DROPPED_OFF,
    label: "Dropped Off",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    value: PartialLeadStatus.CONTACTED,
    label: "Contacted",
    className: "bg-blue-50 text-blue-800 border-blue-200",
  },
  {
    value: PartialLeadStatus.CONVERTED,
    label: "Converted",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  {
    value: PartialLeadStatus.NOT_INTERESTED,
    label: "Not Interested",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
];

function formatDateTime(iso: string) {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function buildWhatsAppFollowUpUrl(lead: PartialLeadRecord): string {
  const greeting = lead.fullName ? `Hi ${lead.fullName.split(" ")[0]}, ` : "Hi, ";
  const text = `${greeting}we noticed you started your internship application at Emperor Smart Solutions. Let us know if you need any help completing your free registration!`;
  return `https://wa.me/91${lead.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export default function PartialLeadsPage() {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [stepFilter, setStepFilter] = useState<number | "">("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  const { data, isLoading, isFetching, refetch } = useQuery<PartialLeadsResponse>({
    queryKey: ["partialLeads", page, limit, search, statusFilter, stepFilter],
    queryFn: () =>
      apiClient("/partial-leads", {
        params: {
          page,
          limit,
          search: search.trim() || undefined,
          status: statusFilter !== "ALL" ? statusFilter : undefined,
          step: stepFilter || undefined,
        },
      }),
    refetchInterval: 30000,
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      status,
      notes,
    }: {
      id: string;
      status?: PartialLeadStatus;
      notes?: string;
    }) =>
      apiClient(`/partial-leads/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, notes }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partialLeads"] });
      setEditingNoteId(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient(`/partial-leads/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partialLeads"] });
      setSelectedIds((prev) => prev.filter((x) => x !== deleteMutation.variables));
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) =>
      apiClient("/partial-leads/bulk-delete", {
        method: "POST",
        body: JSON.stringify({ ids }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partialLeads"] });
      setSelectedIds([]);
    },
  });

  const leads = data?.data || [];
  const meta = data?.meta || { total: 0, page: 1, limit: 20, totalPages: 1 };
  const summary = data?.summary || {
    total: 0,
    droppedOff: 0,
    contacted: 0,
    converted: 0,
    notInterested: 0,
    byStep: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === leads.length && leads.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map((l) => l.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleExportCsv = async () => {
    try {
      setIsExporting(true);
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter !== "ALL") qs.set("status", statusFilter);
      if (stepFilter) qs.set("step", String(stepFilter));
      const token = getStoredToken();
      const res = await fetch(
        `${getApiBaseUrl()}/partial-leads/export${qs.toString() ? `?${qs.toString()}` : ""}`,
        {
          credentials: "include",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      );
      if (!res.ok) throw new Error("Failed to export CSV");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `drop-off-leads-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err?.message || "CSV export failed");
    } finally {
      setIsExporting(false);
    }
  };

  const getStepBadgeClass = (step: number) =>
    STEP_META.find((s) => s.step === step)?.badgeClass ||
    "bg-slate-100 text-slate-700 border-slate-200";

  const getStatusSelectClass = (status: PartialLeadStatus) =>
    STATUS_OPTIONS.find((o) => o.value === status)?.className ||
    "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <PhoneMissed className="w-6 h-6 text-amber-600" />
            Drop-Off Leads (Partial Captures)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Automatically captures visitors who enter their WhatsApp number and leave before final submission. Converts automatically when they submit.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition disabled:opacity-60"
          >
            {isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => {
            setStatusFilter(PartialLeadStatus.DROPPED_OFF);
            setPage(1);
          }}
          className={`text-left bg-white p-4 rounded-xl border transition shadow-xs ${
            statusFilter === PartialLeadStatus.DROPPED_OFF
              ? "border-amber-400 ring-2 ring-amber-100"
              : "border-slate-200 hover:border-amber-300"
          }`}
        >
          <div className="flex items-center justify-between text-amber-600 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Pending Drop-Offs</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{summary.droppedOff}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Ready for WhatsApp / call follow-up</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter(PartialLeadStatus.CONTACTED);
            setPage(1);
          }}
          className={`text-left bg-white p-4 rounded-xl border transition shadow-xs ${
            statusFilter === PartialLeadStatus.CONTACTED
              ? "border-blue-400 ring-2 ring-blue-100"
              : "border-slate-200 hover:border-blue-300"
          }`}
        >
          <div className="flex items-center justify-between text-blue-600 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Contacted</span>
            <UserCheck className="w-4 h-4" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{summary.contacted}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Followed up by HR / counselors</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter(PartialLeadStatus.CONVERTED);
            setPage(1);
          }}
          className={`text-left bg-white p-4 rounded-xl border transition shadow-xs ${
            statusFilter === PartialLeadStatus.CONVERTED
              ? "border-emerald-400 ring-2 ring-emerald-100"
              : "border-slate-200 hover:border-emerald-300"
          }`}
        >
          <div className="flex items-center justify-between text-emerald-600 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Converted</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{summary.converted}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Completed full application</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("ALL");
            setStepFilter("");
            setPage(1);
          }}
          className={`text-left bg-white p-4 rounded-xl border transition shadow-xs ${
            statusFilter === "ALL" && !stepFilter
              ? "border-slate-400 ring-2 ring-slate-100"
              : "border-slate-200 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between text-slate-600 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Total Captured</span>
            <Phone className="w-4 h-4" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{summary.total}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {summary.notInterested} marked not interested
          </div>
        </button>
      </div>

      {/* Step Drop-Off Funnel Breakdown */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Filter className="w-3.5 h-3.5 text-blue-600" />
            Where Unconverted Users Dropped Off (Click to Filter)
          </div>
          {stepFilter !== "" && (
            <button
              type="button"
              onClick={() => {
                setStepFilter("");
                setPage(1);
              }}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Clear Step Filter
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {STEP_META.map((item) => {
            const count = summary.byStep[item.step] || 0;
            const active = stepFilter === item.step;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => {
                  setStepFilter(active ? "" : item.step);
                  setPage(1);
                }}
                className={`p-2.5 rounded-lg border text-left transition ${
                  active
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800"
                }`}
              >
                <div
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    active ? "text-blue-100" : "text-slate-500"
                  }`}
                >
                  Step 0{item.step}
                </div>
                <div className="flex items-baseline justify-between mt-0.5">
                  <span className="text-xs font-bold">{item.label}</span>
                  <span className="text-base font-extrabold">{count}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters & Bulk Actions */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search phone number, name, email, college, campaign..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value={PartialLeadStatus.DROPPED_OFF}>Pending Drop-Offs</option>
              <option value={PartialLeadStatus.CONTACTED}>Contacted</option>
              <option value={PartialLeadStatus.CONVERTED}>Converted</option>
              <option value={PartialLeadStatus.NOT_INTERESTED}>Not Interested</option>
            </select>

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Delete ${selectedIds.length} selected partial lead(s)?`)) {
                    bulkDeleteMutation.mutate(selectedIds);
                  }
                }}
                disabled={bulkDeleteMutation.isPending}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete ({selectedIds.length})
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            <span className="text-xs font-medium">Loading drop-off leads...</span>
          </div>
        ) : leads.length === 0 ? (
          <div className="py-16 text-center px-4">
            <PhoneMissed className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800">No partial leads found</h3>
            <p className="text-xs text-slate-500 mt-1">
              Whenever a visitor enters a 10-digit WhatsApp number on the form and leaves before submitting, their details will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={leads.length > 0 && selectedIds.length === leads.length}
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300"
                    />
                  </th>
                  <th className="py-3 px-4">WhatsApp Number & Quick Contact</th>
                  <th className="py-3 px-4">Captured Details</th>
                  <th className="py-3 px-4">Stopped At</th>
                  <th className="py-3 px-4">Source / Ad</th>
                  <th className="py-3 px-4">Follow-Up Status</th>
                  <th className="py-3 px-4">Captured / Updated</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {leads.map((lead) => {
                  const isEditingNote = editingNoteId === lead.id;
                  return (
                    <tr key={lead.id} className="hover:bg-slate-50/70 transition align-top">
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(lead.id)}
                          onChange={() => toggleSelectOne(lead.id)}
                          className="rounded border-slate-300 mt-1"
                        />
                      </td>

                      {/* WhatsApp Number + Instant Action Pills */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-sm text-slate-900 select-all">
                          +91 {lead.whatsappNumber}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <a
                            href={buildWhatsAppFollowUpUrl(lead)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              if (lead.status === PartialLeadStatus.DROPPED_OFF) {
                                updateMutation.mutate({
                                  id: lead.id,
                                  status: PartialLeadStatus.CONTACTED,
                                });
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[10px] font-bold transition"
                          >
                            <MessageCircle className="w-3 h-3" />
                            WhatsApp
                          </a>
                          <a
                            href={`tel:+91${lead.whatsappNumber}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-[10px] font-bold transition"
                          >
                            <Phone className="w-3 h-3" />
                            Call
                          </a>
                        </div>
                      </td>

                      {/* Captured Fields */}
                      <td className="py-3.5 px-4 min-w-[200px]">
                        {lead.fullName || lead.email || lead.institutionName ? (
                          <div className="space-y-0.5">
                            {lead.fullName && (
                              <div className="font-bold text-slate-900">{lead.fullName}</div>
                            )}
                            {lead.email && (
                              <div className="text-slate-600 truncate max-w-[230px]">
                                {lead.email}
                              </div>
                            )}
                            {(lead.degreeName || lead.institutionName) && (
                              <div className="text-[11px] text-slate-500">
                                {[lead.degreeName, lead.institutionName, lead.passingYear]
                                  .filter(Boolean)
                                  .join(" | ")}
                              </div>
                            )}
                            {(lead.gender || lead.dateOfBirth) && (
                              <div className="text-[10px] text-slate-400">
                                {[lead.gender, lead.dateOfBirth].filter(Boolean).join(" | ")}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[11px] font-medium">
                            Number only (left at Step 1)
                          </span>
                        )}

                        {/* Inline Notes Display / Editor */}
                        {isEditingNote ? (
                          <div className="mt-2 flex items-center gap-1.5">
                            <input
                              type="text"
                              value={noteDraft}
                              onChange={(e) => setNoteDraft(e.target.value)}
                              placeholder="Add call / WhatsApp note..."
                              className="flex-1 px-2 py-1 border border-blue-300 rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateMutation.mutate({ id: lead.id, notes: noteDraft })
                              }
                              className="p-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                              title="Save note"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(null)}
                              className="p-1 rounded bg-slate-200 text-slate-600 hover:bg-slate-300"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          lead.notes && (
                            <div className="mt-1.5 px-2 py-1 rounded bg-amber-50/70 border border-amber-100 text-[11px] text-amber-900">
                              <span className="font-semibold">Note:</span> {lead.notes}
                            </div>
                          )
                        )}
                      </td>

                      {/* Step Reached */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {lead.status === PartialLeadStatus.CONVERTED &&
                        lead.convertedApplicationId ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              Submitted
                            </span>
                            <div>
                              <Link
                                href={`/candidates/${lead.convertedApplicationId}`}
                                className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-blue-600 hover:underline"
                              >
                                {lead.convertedApplicationCode || "View Application"}
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            </div>
                          </div>
                        ) : (
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${getStepBadgeClass(
                              lead.lastStepReached,
                            )}`}
                          >
                            Step 0{lead.lastStepReached} ({lead.lastStepLabel})
                          </span>
                        )}
                      </td>

                      {/* Attribution */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {lead.utmSource || lead.utmCampaign || lead.fbclid ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-bold">
                              {lead.utmSource || (lead.fbclid ? "Meta Ads" : "Campaign")}
                            </span>
                            {lead.utmCampaign && (
                              <div className="text-[10px] text-slate-500 max-w-[140px] truncate">
                                {lead.utmCampaign}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">Direct / Organic</span>
                        )}
                      </td>

                      {/* Status Dropdown */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          value={lead.status}
                          onChange={(e) =>
                            updateMutation.mutate({
                              id: lead.id,
                              status: e.target.value as PartialLeadStatus,
                            })
                          }
                          disabled={updateMutation.isPending}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer focus:outline-none ${getStatusSelectClass(
                            lead.status,
                          )}`}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Timestamps */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-[11px] text-slate-500">
                        <div>{formatDateTime(lead.updatedAt)}</div>
                        {lead.createdAt !== lead.updatedAt && (
                          <div className="text-[10px] text-slate-400">
                            First: {formatDateTime(lead.createdAt)}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(lead.id);
                              setNoteDraft(lead.notes || "");
                            }}
                            title="Add / Edit follow-up note"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                          >
                            <StickyNote className="w-4 h-4" />
                          </button>
                          {lead.status !== PartialLeadStatus.NOT_INTERESTED &&
                            lead.status !== PartialLeadStatus.CONVERTED && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateMutation.mutate({
                                    id: lead.id,
                                    status: PartialLeadStatus.NOT_INTERESTED,
                                  })
                                }
                                title="Mark Not Interested"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                              >
                                <Ban className="w-4 h-4" />
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Delete partial lead +91 ${lead.whatsappNumber}?`)) {
                                deleteMutation.mutate(lead.id);
                              }
                            }}
                            title="Delete lead"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {meta.totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              Showing page <strong>{meta.page}</strong> of <strong>{meta.totalPages}</strong> (
              {meta.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 font-semibold"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                disabled={page >= meta.totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 font-semibold"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
