"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import {
  CheckCircle,
  Loader2,
  Save,
  Send,
  Activity,
  ShieldCheck,
  AlertTriangle,
  Globe,
} from "lucide-react";

const MARKETING_FIELD_DEFS = [
  {
    key: "META_PIXEL_ID",
    label: "Meta Pixel / Dataset ID",
    placeholder: "e.g. 1234567890123456",
    helper: "From Meta Events Manager → Data Sources → Settings → Dataset ID.",
    isSecret: false,
  },
  {
    key: "META_CAPI_ACCESS_TOKEN",
    label: "Meta Conversions API (CAPI) Access Token",
    placeholder: "Paste System User Access Token (EAA...)",
    helper: "Events Manager → Settings → Conversions API → Generate access token. Stored securely & masked.",
    isSecret: true,
  },
  {
    key: "META_CAPI_TEST_EVENT_CODE",
    label: "Meta Test Event Code (Optional — Clear Before Live Ads)",
    placeholder: "e.g. TEST12345",
    helper: "Events Manager → Test Events tab. Use during setup verification, then clear before running paid ads.",
    isSecret: false,
  },
  {
    key: "META_DOMAIN_VERIFICATION",
    label: "Meta Domain Verification Tag Value",
    placeholder: "e.g. abc123xyz456...",
    helper: "Business Settings → Brand Safety → Domains → HTML meta tag content value.",
    isSecret: false,
  },
  {
    key: "META_PROGRAM_VALUE_INR",
    label: "Program Fee Value (INR) for CRM Purchase Signal",
    placeholder: "30000",
    helper: "Sent automatically as Purchase value in INR when HR marks a candidate SELECTED.",
    isSecret: false,
  },
  {
    key: "GA4_MEASUREMENT_ID",
    label: "Google Analytics 4 Measurement ID (Optional)",
    placeholder: "e.g. G-XXXXXXXXXX",
    helper: "Tracks public landing funnel events alongside Meta Pixel.",
    isSecret: false,
  },
  {
    key: "CLARITY_PROJECT_ID",
    label: "Microsoft Clarity Project ID (Optional)",
    placeholder: "e.g. abcdef1234",
    helper: "Free heatmaps & session recordings to optimize Meta Ad conversion rate.",
    isSecret: false,
  },
  {
    key: "GOOGLE_SITE_VERIFICATION",
    label: "Google Search Console Verification Code (Optional)",
    placeholder: "HTML tag content token",
    helper: "Injected automatically into <head> for Google Search Console domain verification.",
    isSecret: false,
  },
];

const MARKETING_KEYS_SET = new Set([
  ...MARKETING_FIELD_DEFS.map((f) => f.key),
  "META_SKIP_BREAK_GLASS_FOR_ADS",
  "META_CAPI_API_VERSION",
]);

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});

  const { data: settings, isLoading } = useQuery({
    queryKey: ["systemSettings"],
    queryFn: () => apiClient("/settings"),
  });

  useEffect(() => {
    if (!Array.isArray(settings)) return;
    const next: Record<string, string> = {};
    for (const s of settings) {
      next[s.key] = s.value ?? "";
    }
    setDraftValues(next);
  }, [settings]);

  const updateSettingMutation = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      apiClient(`/settings/${key}`, {
        method: "PUT",
        body: JSON.stringify({ value }),
      }),
    onSuccess: () => {
      setSuccessMessage("Setting saved and logged in audit trail.");
      queryClient.invalidateQueries({ queryKey: ["systemSettings"] });
      queryClient.invalidateQueries({ queryKey: ["metaCapiHealth"] });
    },
  });

  const saveAllMarketingMutation = useMutation({
    mutationFn: async () => {
      const keysToSave = [...MARKETING_FIELD_DEFS.map((f) => f.key), "META_SKIP_BREAK_GLASS_FOR_ADS"];
      for (const key of keysToSave) {
        const val = draftValues[key] ?? "";
        // Skip unchanged masked secret placeholder
        if (key === "META_CAPI_ACCESS_TOKEN" && val.startsWith("••••")) continue;
        await apiClient(`/settings/${key}`, {
          method: "PUT",
          body: JSON.stringify({ value: val }),
        });
      }
    },
    onSuccess: () => {
      setSuccessMessage("All Meta Ads, CAPI & Analytics settings saved live (no redeploy needed!).");
      queryClient.invalidateQueries({ queryKey: ["systemSettings"] });
      queryClient.invalidateQueries({ queryKey: ["metaCapiHealth"] });
    },
  });

  const sendTestMutation = useMutation({
    mutationFn: () =>
      apiClient("/marketing/test-signal", {
        method: "POST",
        body: JSON.stringify({ eventName: "Lead" }),
      }),
    onSuccess: (res: any) => {
      const log = res?.log;
      if (res?.success) {
        setTestResult({
          ok: true,
          text: `Live CAPI Signal Verified! Meta accepted ${log?.eventsReceived ?? 1} event (fbtrace_id: ${log?.fbTraceId || "ok"}).`,
        });
      } else {
        setTestResult({
          ok: false,
          text: log?.errorMessage || "Signal failed — check Meta Pixel ID & CAPI Access Token.",
        });
      }
      queryClient.invalidateQueries({ queryKey: ["metaCapiHealth"] });
    },
    onError: (err: any) => {
      setTestResult({ ok: false, text: err?.message || "Failed to send test signal." });
    },
  });

  const settingMap: Record<string, any> = {};
  if (Array.isArray(settings)) {
    for (const s of settings) settingMap[s.key] = s;
  }

  const skipBreakGlass = (draftValues["META_SKIP_BREAK_GLASS_FOR_ADS"] || "false").toLowerCase() === "true";
  const generalSettings = Array.isArray(settings)
    ? settings.filter((s: any) => !MARKETING_KEYS_SET.has(s.key))
    : [];

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            System Settings &amp; Marketing Integrations
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure Meta Pixel, Conversions API (CAPI), SEO verification tags, GA4, Clarity, and portal settings
          </p>
        </div>

        <Link
          href="/meta-signals"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shrink-0"
        >
          <Activity className="w-3.5 h-3.5" /> Open Meta Signals Console
        </Link>
      </div>

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{successMessage}</span>
        </div>
      )}

      {/* SECTION 1: META ADS, CAPI, SEO & ANALYTICS */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              Meta Ads (Pixel + CAPI), SEO &amp; Analytics
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Updates apply immediately across the live website and backend CAPI dispatcher—no redeploy needed.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-8 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600 mb-2" />
            <p className="text-xs">Loading integration settings...</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {MARKETING_FIELD_DEFS.map((field) => {
                const meta = settingMap[field.key];
                const isConfigured = Boolean(meta?.isConfigured);
                return (
                  <div key={field.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-800">{field.label}</label>
                      {field.isSecret && isConfigured && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                          Configured
                        </span>
                      )}
                    </div>
                    <input
                      type={field.isSecret ? "password" : "text"}
                      placeholder={field.placeholder}
                      value={draftValues[field.key] ?? ""}
                      onChange={(e) =>
                        setDraftValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
                    />
                    <p className="text-[11px] text-slate-500 leading-snug">{field.helper}</p>
                  </div>
                );
              })}
            </div>

            {/* Break-Glass A/B Bypass Toggle for Meta Ads */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-900">
                  Auto-Skip Break-Glass Intro for Meta Ads Traffic
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  When ON, visitors arriving with <code className="font-mono">?fbclid=</code> or{" "}
                  <code className="font-mono">utm_source=meta/fb/ig</code> jump straight to the ₹30,000 card &amp; pendulum form. You can also test anytime using <code className="font-mono">?direct=1</code>.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraftValues((prev) => ({
                    ...prev,
                    META_SKIP_BREAK_GLASS_FOR_ADS: skipBreakGlass ? "false" : "true",
                  }))
                }
                className={`px-4 py-2 rounded-xl text-xs font-black border transition shrink-0 ${
                  skipBreakGlass
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"
                }`}
              >
                {skipBreakGlass ? "ON — Skip for Meta Ads" : "OFF — Show Break-Glass"}
              </button>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setSuccessMessage(null);
                  saveAllMarketingMutation.mutate();
                }}
                disabled={saveAllMarketingMutation.isPending}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-sm transition disabled:opacity-60"
              >
                {saveAllMarketingMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Save Marketing &amp; SEO Settings</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTestResult(null);
                  sendTestMutation.mutate();
                }}
                disabled={sendTestMutation.isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition disabled:opacity-60"
              >
                {sendTestMutation.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Send Test CAPI Signal</span>
              </button>
            </div>

            {testResult && (
              <div
                className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
                  testResult.ok
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                )}
                <span className="font-semibold">{testResult.text}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* SECTION 2: GENERAL SYSTEM SETTINGS */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="text-base font-black text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
          <Globe className="w-5 h-5 text-slate-600" />
          General Portal Settings
        </h2>

        <div className="divide-y divide-slate-100">
          {generalSettings.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500">
              No general system settings found.
            </div>
          ) : (
            generalSettings.map((s: any) => (
              <div
                key={s.id}
                className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row justify-between sm:items-center gap-4 text-xs"
              >
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-900 text-sm font-mono">{s.key}</span>
                  <p className="text-slate-500 text-xs">
                    {s.description || "System configuration variable"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    defaultValue={s.value}
                    onBlur={(e) => {
                      if (e.target.value !== s.value) {
                        updateSettingMutation.mutate({ key: s.key, value: e.target.value });
                      }
                    }}
                    className="px-3 py-1.5 border rounded-lg text-xs font-mono w-64 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
