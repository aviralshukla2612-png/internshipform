"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import {
  Activity,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Send,
  Settings,
  Loader2,
  ShieldCheck,
  Sparkles,
  RotateCcw,
} from "lucide-react";

const EMQ_KEYS: Array<{ key: string; label: string }> = [
  { key: "em", label: "em" },
  { key: "ph", label: "ph" },
  { key: "fn", label: "fn" },
  { key: "ln", label: "ln" },
  { key: "fbp", label: "fbp" },
  { key: "fbc", label: "fbc" },
  { key: "ip", label: "ip" },
  { key: "ua", label: "ua" },
];

export default function MetaSignalsPage() {
  const queryClient = useQueryClient();
  const [eventFilter, setEventFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [page, setPage] = useState(1);

  const [testEventName, setTestEventName] = useState("Lead");
  const [testCodeOverride, setTestCodeOverride] = useState("");
  const [testFeedback, setTestFeedback] = useState<{
    success: boolean;
    message: string;
    fbTraceId?: string | null;
  } | null>(null);

  const { data: health, isLoading: healthLoading, refetch: refetchHealth } = useQuery({
    queryKey: ["metaCapiHealth"],
    queryFn: () => apiClient("/marketing/health"),
    refetchInterval: 30_000,
  });

  const { data: signals, isLoading: signalsLoading, refetch: refetchSignals } = useQuery({
    queryKey: ["metaCapiSignals", page, eventFilter, statusFilter, sourceFilter],
    queryFn: () =>
      apiClient("/marketing/signals", {
        params: {
          page,
          limit: 20,
          eventName: eventFilter || undefined,
          deliveryStatus: statusFilter || undefined,
          source: sourceFilter || undefined,
        },
      }),
    refetchInterval: 30_000,
  });

  const testSignalMutation = useMutation({
    mutationFn: () =>
      apiClient("/marketing/test-signal", {
        method: "POST",
        body: JSON.stringify({
          eventName: testEventName,
          testEventCode: testCodeOverride.trim() || undefined,
        }),
      }),
    onSuccess: (res: any) => {
      const log = res?.log;
      if (res?.success) {
        setTestFeedback({
          success: true,
          message: `Meta received ${log?.eventsReceived ?? 1} test ${log?.eventName} signal! Check Meta Events Manager → Test Events.`,
          fbTraceId: log?.fbTraceId,
        });
      } else {
        setTestFeedback({
          success: false,
          message: log?.errorMessage || "Test signal did not succeed. Verify Pixel ID & CAPI Access Token in Settings.",
          fbTraceId: log?.fbTraceId,
        });
      }
      queryClient.invalidateQueries({ queryKey: ["metaCapiHealth"] });
      queryClient.invalidateQueries({ queryKey: ["metaCapiSignals"] });
    },
    onError: (err: any) => {
      setTestFeedback({
        success: false,
        message: err?.message || "Failed to dispatch test signal.",
      });
    },
  });

  const retryMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient(`/marketing/signals/${id}/retry`, {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["metaCapiHealth"] });
      queryClient.invalidateQueries({ queryKey: ["metaCapiSignals"] });
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SENT":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3 h-3" /> Sent
          </span>
        );
      case "FAILED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
            <XCircle className="w-3 h-3" /> Failed
          </span>
        );
      case "SKIPPED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
            <AlertTriangle className="w-3 h-3" /> Skipped
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
            {status}
          </span>
        );
    }
  };

  const checklist = health?.checklist;
  const metrics = health?.metrics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Activity className="w-6 h-6 text-blue-600" />
            Meta Pixel &amp; Conversions API (CAPI) Signals
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify live server-to-Meta signal delivery, deduplication IDs, EMQ match fields, and retry failed events
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              refetchHealth();
              refetchSignals();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
          >
            <Settings className="w-3.5 h-3.5" /> Configure Meta Keys
          </Link>
        </div>
      </div>

      {/* Live Setup Checklist Strip */}
      {checklist && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-2.5 text-xs">
          <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] mr-1">
            Live Readiness:
          </span>
          {[
            { ok: checklist.pixelConfigured, label: "Meta Pixel ID" },
            { ok: checklist.capiTokenConfigured, label: "CAPI Access Token" },
            { ok: checklist.domainVerified, label: "Domain Verification Tag" },
            { ok: checklist.ga4Configured, label: "GA4" },
            { ok: checklist.clarityConfigured, label: "Clarity Heatmaps" },
          ].map((item) => (
            <span
              key={item.label}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                item.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-slate-50 border-slate-200 text-slate-500"
              }`}
            >
              {item.ok ? (
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-3 h-3 text-amber-500" />
              )}
              {item.label}
            </span>
          ))}
          {checklist.testModeActive && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 border border-amber-300 text-amber-900">
              <Sparkles className="w-3 h-3" /> Test Event Mode Active
            </span>
          )}
        </div>
      )}

      {/* Health KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Delivery Success Rate
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {healthLoading
              ? "—"
              : metrics?.successRatePercent !== null && metrics?.successRatePercent !== undefined
                ? `${metrics.successRatePercent}%`
                : "N/A"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            24h: <strong className="text-emerald-600">{metrics?.last24hSent ?? 0} sent</strong> •{" "}
            <strong className="text-rose-600">{metrics?.last24hFailed ?? 0} failed</strong>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Signals Received by Meta
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-1">
            {healthLoading ? "—" : metrics?.sentCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Total logged: {metrics?.totalCount ?? 0} ({metrics?.skippedCount ?? 0} skipped)
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Failed Signals
          </div>
          <div
            className={`text-2xl font-black mt-1 ${
              (metrics?.failedCount ?? 0) > 0 ? "text-rose-600" : "text-slate-900"
            }`}
          >
            {healthLoading ? "—" : metrics?.failedCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Click Retry on any failed row below
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Avg Lead/CRM Match Params
          </div>
          <div className="text-2xl font-black text-blue-600 mt-1">
            {healthLoading ? "—" : `${metrics?.avgMatchParams ?? 0} / 13`}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            SHA-256 PII + fbp / fbc / IP / UA
          </div>
        </div>
      </div>

      {/* 1-Click Live Test Signal Verification Panel */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Test Live Meta CAPI Signal Connection
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Fires a live server-side event to Meta Graph API right now and confirms immediately whether Meta accepted it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={testEventName}
              onChange={(e) => setTestEventName(e.target.value)}
              className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-white"
            >
              <option value="Lead">Lead (Form Submit)</option>
              <option value="ViewContent">ViewContent (Glass Break)</option>
              <option value="Schedule">Schedule (Interview)</option>
              <option value="Purchase">Purchase (₹30,000 Selected)</option>
            </select>

            <input
              type="text"
              placeholder="Optional TESTxxxxx override"
              value={testCodeOverride}
              onChange={(e) => setTestCodeOverride(e.target.value)}
              className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs font-mono text-white placeholder:text-slate-500 w-48"
            />

            <button
              type="button"
              onClick={() => {
                setTestFeedback(null);
                testSignalMutation.mutate();
              }}
              disabled={testSignalMutation.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition disabled:opacity-60"
            >
              {testSignalMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Send Test Signal</span>
            </button>
          </div>
        </div>

        {testFeedback && (
          <div
            className={`p-3 rounded-xl text-xs flex flex-wrap items-center justify-between gap-2 border ${
              testFeedback.success
                ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-200"
                : "bg-rose-950/80 border-rose-500/50 text-rose-200"
            }`}
          >
            <span className="font-semibold">{testFeedback.message}</span>
            {testFeedback.fbTraceId && (
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-black/40">
                fbtrace_id: {testFeedback.fbTraceId}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={eventFilter}
          onChange={(e) => {
            setEventFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 font-semibold"
        >
          <option value="">All Events</option>
          <option value="PageView">PageView</option>
          <option value="ViewContent">ViewContent</option>
          <option value="StartApplication">StartApplication</option>
          <option value="Lead">Lead</option>
          <option value="QualifiedLead">QualifiedLead (Shortlisted)</option>
          <option value="Schedule">Schedule (Interview)</option>
          <option value="Purchase">Purchase (₹30,000 Selected)</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 font-semibold"
        >
          <option value="">All Statuses</option>
          <option value="SENT">Sent (Received by Meta)</option>
          <option value="FAILED">Failed</option>
          <option value="SKIPPED">Skipped (Keys Not Set)</option>
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 font-semibold"
        >
          <option value="">All Sources</option>
          <option value="WEB_RELAY">Web Funnel Relay</option>
          <option value="APPLICATION_SUBMIT">Form Submit (Lead)</option>
          <option value="CRM_STATUS">HR CRM Status Auto-Fire</option>
          <option value="ADMIN_TEST">Admin Test Signal</option>
        </select>
      </div>

      {/* Signal Delivery Log Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto shadow-xs">
        <table className="w-full min-w-[920px] text-left text-xs">
          <thead className="bg-slate-50 border-b text-slate-500 font-bold uppercase tracking-wider text-[10px]">
            <tr>
              <th className="p-3">Time</th>
              <th className="p-3">Event &amp; Source</th>
              <th className="p-3">Candidate / UTM</th>
              <th className="p-3">Dedup Event ID</th>
              <th className="p-3">EMQ Match Signals</th>
              <th className="p-3">Delivery &amp; Meta Trace</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {signalsLoading ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
                  Loading Meta CAPI signal logs...
                </td>
              </tr>
            ) : !signals?.data || signals.data.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-500">
                  No Meta CAPI signals recorded yet. Open the public portal or click &quot;Send Test Signal&quot; above.
                </td>
              </tr>
            ) : (
              signals.data.map((row: any) => {
                const matched = row.matchedFields || {};
                return (
                  <tr key={row.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-3 text-slate-500 whitespace-nowrap">
                      {new Date(row.createdAt).toLocaleString("en-IN", {
                        dateStyle: "short",
                        timeStyle: "medium",
                      })}
                    </td>

                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-slate-900">{row.eventName}</span>
                        {row.isTestEvent && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                            TEST
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {row.source}
                        {row.customData?.value ? ` • ₹${row.customData.value}` : ""}
                      </div>
                    </td>

                    <td className="p-3">
                      {row.application ? (
                        <div>
                          <Link
                            href={`/candidates/${row.application.id}`}
                            className="font-bold text-blue-600 hover:underline"
                          >
                            {row.application.candidate?.fullName || row.application.applicationCode}
                          </Link>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {row.application.utmSource
                              ? `${row.application.utmSource}${row.application.utmCampaign ? ` / ${row.application.utmCampaign}` : ""}`
                              : row.application.applicationCode}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">Anonymous visitor</span>
                      )}
                    </td>

                    <td className="p-3 font-mono text-[10px] text-slate-500 max-w-[160px] truncate" title={row.eventId}>
                      {row.eventId}
                    </td>

                    <td className="p-3">
                      <div className="flex flex-wrap gap-1 max-w-[200px]">
                        {EMQ_KEYS.map((k) => (
                          <span
                            key={k.key}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                              matched[k.key]
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            {k.label}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="p-3">
                      <div className="space-y-1">
                        {getStatusBadge(row.deliveryStatus)}
                        {row.fbTraceId && (
                          <div className="text-[10px] font-mono text-slate-500 truncate max-w-[180px]" title={row.fbTraceId}>
                            trace: {row.fbTraceId}
                          </div>
                        )}
                        {row.errorMessage && (
                          <div
                            className="text-[10px] text-rose-600 max-w-[220px] truncate"
                            title={row.errorMessage}
                          >
                            {row.errorMessage}
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="p-3 text-right whitespace-nowrap">
                      {(row.deliveryStatus === "FAILED" || row.deliveryStatus === "SKIPPED") && (
                        <button
                          type="button"
                          onClick={() => retryMutation.mutate(row.id)}
                          disabled={retryMutation.isPending}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold transition"
                        >
                          <RotateCcw className="w-3 h-3" /> Retry
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {signals?.meta && signals.meta.totalPages > 1 && (
          <div className="p-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Page {signals.meta.page} of {signals.meta.totalPages} ({signals.meta.total} signals)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded border border-slate-200 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= signals.meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-2.5 py-1 rounded border border-slate-200 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
