"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Link2,
  Send,
  SkipForward,
  Sparkles,
  X,
} from "lucide-react";
import { buildPersonalizedMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { formatMonthLabel } from "@/lib/months";

/**
 * Interactive 2-5 minute WhatsApp Queue Runner (inspired by Reference Image 2).
 * Opens each student's WhatsApp chat pre-filled with their personalized message & clickable link.
 */
export default function QueueModal({
  queueStudents,
  category, // "fee" | "notice"
  billingMonth,
  settings,
  onClose,
  onActionLogged,
  onMarkPaid,
}) {
  const [index, setIndex] = useState(0);
  const [completedMap, setCompletedMap] = useState({}); // { [studentId]: "sent" | "skipped" }
  const [draftOverrides, setDraftOverrides] = useState({}); // { [studentId]: customEditedText }
  const [busy, setBusy] = useState(false);

  const total = queueStudents.length;
  const current = queueStudents[index] || null;
  const completedCount = Object.keys(completedMap).length;
  const isFinished = total === 0 || index >= total;

  const isFeeMode = category === "fee";
  const monthLabel = formatMonthLabel(billingMonth);
  const defaultTemplate = isFeeMode
    ? settings?.fee_message_template
    : settings?.notice_message_template;
  const formLink = isFeeMode ? settings?.fee_form_link : settings?.notice_link;
  const attachLink = isFeeMode ? settings?.attach_fee_link : settings?.attach_notice_link;
  const whatsappMode = settings?.whatsapp_mode || "web";

  const computedMessage = current
    ? buildPersonalizedMessage({
        student: current,
        defaultTemplate,
        customText: isFeeMode ? current.custom_fee_msg : current.custom_notice_msg,
        monthLabel,
        formLink,
        attachLink,
        autoPrefixName: settings?.auto_prefix_name !== false,
      })
    : "";

  const editableDraft = current ? draftOverrides[current.id] ?? computedMessage : "";

  async function logAndAdvance(status) {
    if (!current || busy) return;
    setBusy(true);

    // Open WhatsApp right inside click handler so browser never blocks popup
    if (status === "sent") {
      const url = buildWhatsAppUrl(current.phone, editableDraft, whatsappMode);
      if (url) {
        window.open(url, whatsappMode === "desktop" ? "_self" : "_blank", "noopener,noreferrer");
      }
    }

    try {
      await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: current.id,
          category,
          billing_month: isFeeMode ? billingMonth : "",
          message_text: editableDraft,
          status,
        }),
      });
      setCompletedMap((prev) => ({ ...prev, [current.id]: status }));
      onActionLogged?.();
      setIndex((prev) => prev + 1);
    } finally {
      setBusy(false);
    }
  }

  // Allow pressing Enter (outside textarea) to send & move to next student fast
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key !== "Enter" || isFinished || busy) return;
      const tag = document.activeElement?.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "BUTTON") return;
      e.preventDefault();
      logAndAdvance("sent");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  async function handleMarkPaidInsideQueue() {
    if (!current || !onMarkPaid || busy) return;
    setBusy(true);
    try {
      await onMarkPaid(current, "paid");
      setCompletedMap((prev) => ({ ...prev, [current.id]: "skipped" }));
      setIndex((prev) => prev + 1);
    } finally {
      setBusy(false);
    }
  }

  const progressPct = total > 0 ? Math.round((Math.min(index, total) / total) * 100) : 100;
  const hasCustom = Boolean(
    current && (isFeeMode ? current.custom_fee_msg : current.custom_notice_msg)
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
      <div className="skeuo-card animate-modal-pop w-full max-w-[430px] rounded-[30px] p-5 max-h-[92dvh] overflow-y-auto phone-scroll">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 mb-1">
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                1 Queue Ready
              </span>
              <span>—</span>
              <span className="inline-flex items-center gap-1 text-slate-900">
                <span className="w-4 h-4 rounded-full bg-slate-900 text-white text-[10px] flex items-center justify-center">
                  2
                </span>
                Send on WhatsApp
              </span>
            </div>
            <h2 className="text-base font-extrabold text-slate-900">
              {isFeeMode ? `Fee Reminder Queue (${monthLabel})` : "Important Update Queue"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar (Inspired by Reference Image 2) */}
        <div className="skeuo-inset rounded-2xl p-3 mb-4">
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-slate-700">
              {isFinished ? "Queue Complete!" : `Student ${index + 1} of ${total}`}
            </span>
            <span className="text-emerald-700">
              {completedCount} / {total} Done
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-200/90 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-400"
              style={{ width: `${Math.max(progressPct, isFinished ? 100 : 4)}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">
            Mode:{" "}
            <strong className="text-slate-700">
              {whatsappMode === "desktop" ? "WhatsApp Desktop App" : "WhatsApp Web (wa.me)"}
            </strong>{" "}
            • Button dabate hi chat khulegi, bas WhatsApp me Enter dabaye!
          </p>
        </div>

        {isFinished ? (
          <div className="text-center py-6">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 mb-3">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">Sabhi Messages Complete!</h3>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              {Object.values(completedMap).filter((s) => s === "sent").length} students ko WhatsApp open kiya gaya,{" "}
              {Object.values(completedMap).filter((s) => s === "skipped").length} skipped.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="skeuo-dark-btn w-full py-3 rounded-full text-sm font-bold"
            >
              Done & Back to Dashboard
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Current Student Card */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-extrabold text-slate-900">
                      {current.name}
                    </span>
                    {hasCustom ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        <Sparkles className="w-3 h-3" />
                        Custom Msg
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        Default Msg
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono">
                    +{current.phone}
                    {current.room_no ? ` • Room ${current.room_no}` : ""}
                    {Number(current.monthly_fee) > 0
                      ? ` • ₹${Number(current.monthly_fee).toLocaleString("en-IN")}`
                      : ""}
                  </p>
                </div>

                {isFeeMode && onMarkPaid && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleMarkPaidInsideQueue}
                    className="shrink-0 text-[11px] font-bold px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition"
                  >
                    Mark Paid
                  </button>
                )}
              </div>
            </div>

            {/* Editable Live Message Preview */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  WhatsApp Message Preview (aap yahan bhi edit kar sakte ho):
                </label>
                {attachLink && formLink && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                    <Link2 className="w-3 h-3" /> Link Attached
                  </span>
                )}
              </div>
              <textarea
                rows={6}
                value={editableDraft}
                onChange={(e) =>
                  setDraftOverrides((prev) => ({
                    ...prev,
                    [current.id]: e.target.value,
                  }))
                }
                className="w-full skeuo-inset rounded-2xl p-3.5 text-[13px] leading-relaxed text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            {/* Navigation + Glossy Obsidian Send CTA */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={index === 0 || busy}
                onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
                className="w-11 h-11 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 shrink-0"
                title="Previous Student"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => logAndAdvance("skipped")}
                className="px-4 h-11 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1.5 shrink-0"
              >
                <SkipForward className="w-3.5 h-3.5" />
                Skip
              </button>

              <button
                type="button"
                disabled={busy || !editableDraft.trim()}
                onClick={() => logAndAdvance("sent")}
                className="flex-1 h-11 skeuo-dark-btn rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 px-4"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send WhatsApp & Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
                <ExternalLink className="w-3 h-3 opacity-70" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
