"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Layers,
  Link2,
  Search,
  Send,
  SkipForward,
  Sparkles,
  X,
} from "lucide-react";
import { buildPersonalizedMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { formatMonthLabel } from "@/lib/months";

/**
 * Fast WhatsApp Queue Runner with Search & Direct Jump, Copy Message, and Desktop 5-Tab Batch helper.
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
  const [draftOverrides, setDraftOverrides] = useState({});
  const [busy, setBusy] = useState(false);

  // Search & Jump drawer state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerFilter, setPickerFilter] = useState("all"); // "all" | "pending" | "done"
  const [copied, setCopied] = useState(false);
  const [batchNote, setBatchNote] = useState("");

  const total = queueStudents.length;
  const current = queueStudents[index] || null;
  const completedCount = Object.keys(completedMap).length;
  const isFinished = total === 0 || index >= total;

  const isFeeMode = category === "fee";
  const isThanksMode = category === "thanks";
  const monthLabel = formatMonthLabel(billingMonth);
  const pgName = settings?.pg_name || "The Elite Stay PG";
  const defaultThanksTemplate =
    "Hello {name},\n\nThank you for submitting your PG Hostel fee ({fee}) for {month} (Room {room}). Your payment has been received and recorded.\n\nWarm regards,\n{pg}";

  const defaultTemplate = isFeeMode
    ? settings?.fee_message_template
    : isThanksMode
    ? settings?.thanks_message_template || defaultThanksTemplate
    : settings?.notice_message_template;
  const formLink = isFeeMode
    ? settings?.fee_form_link
    : isThanksMode
    ? ""
    : settings?.notice_link;
  const attachLink = isFeeMode
    ? settings?.attach_fee_link
    : isThanksMode
    ? false
    : settings?.attach_notice_link;
  const whatsappMode = settings?.whatsapp_mode || "web";

  function getMessageForStudent(student) {
    if (!student) return "";
    return buildPersonalizedMessage({
      student,
      defaultTemplate,
      customText: isFeeMode
        ? student.custom_fee_msg
        : isThanksMode
        ? ""
        : student.custom_notice_msg,
      monthLabel,
      formLink,
      attachLink,
      autoPrefixName: settings?.auto_prefix_name !== false,
      pgName,
    });
  }

  const computedMessage = getMessageForStudent(current);
  const editableDraft = current ? draftOverrides[current.id] ?? computedMessage : "";

  function findNextPendingIndex(fromIdx) {
    for (let i = fromIdx + 1; i < total; i++) {
      if (!completedMap[queueStudents[i].id]) return i;
    }
    for (let i = 0; i < fromIdx; i++) {
      if (!completedMap[queueStudents[i].id]) return i;
    }
    return total;
  }

  async function logAndAdvance(status) {
    if (!current || busy) return;
    setBusy(true);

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
          billing_month: isFeeMode || isThanksMode ? billingMonth : "",
          message_text: editableDraft,
          status,
        }),
      });
      setCompletedMap((prev) => ({ ...prev, [current.id]: status }));
      onActionLogged?.();
      setIndex(findNextPendingIndex(index));
    } finally {
      setBusy(false);
    }
  }

  // Optional Desktop Helper: Opens up to 5 pending wa.me chats at once (if popups are allowed)
  async function handleOpenBatch5() {
    if (busy) return;
    const pendingItems = queueStudents
      .map((s, idx) => ({ s, idx }))
      .filter(({ s }) => !completedMap[s.id])
      .slice(0, 5);

    if (pendingItems.length === 0) return;
    setBusy(true);
    setBatchNote("");

    let openedCount = 0;
    const nextDone = {};
    for (const { s } of pendingItems) {
      const msg = draftOverrides[s.id] ?? getMessageForStudent(s);
      const url = buildWhatsAppUrl(s.phone, msg, "web");
      const win = window.open(url, "_blank", "noopener,noreferrer");
      if (win) openedCount++;
      nextDone[s.id] = "sent";
      await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: s.id,
          category,
          billing_month: isFeeMode || isThanksMode ? billingMonth : "",
          message_text: msg,
          status: "sent",
        }),
      });
    }

    setCompletedMap((prev) => ({ ...prev, ...nextDone }));
    onActionLogged?.();
    if (openedCount < pendingItems.length) {
      setBatchNote(
        `Your browser opened ${openedCount} of ${pendingItems.length} tabs (mobile browsers block multiple tabs; please use 1-tap Send).`
      );
    } else {
      setBatchNote(`${openedCount} WhatsApp chats opened in new tabs!`);
    }

    const remainingIdx = queueStudents.findIndex(
      (s) => !completedMap[s.id] && !nextDone[s.id]
    );
    setIndex(remainingIdx === -1 ? total : remainingIdx);
    setBusy(false);
  }

  async function handleCopyMessage() {
    if (!editableDraft) return;
    try {
      await navigator.clipboard.writeText(editableDraft);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  // Allow pressing Enter (outside inputs) to send & advance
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
      setIndex(findNextPendingIndex(index));
    } finally {
      setBusy(false);
    }
  }

  const filteredQueueList = queueStudents
    .map((student, idx) => ({
      student,
      idx,
      status: completedMap[student.id] || "pending",
    }))
    .filter(({ student, status }) => {
      if (pickerFilter === "pending" && status !== "pending") return false;
      if (pickerFilter === "done" && status === "pending") return false;
      const q = pickerSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        student.name.toLowerCase().includes(q) ||
        student.phone.includes(q) ||
        (student.room_no || "").toLowerCase().includes(q)
      );
    });

  const progressPct = total > 0 ? Math.round((completedCount / total) * 100) : 100;
  const hasCustom = Boolean(
    current && (isFeeMode ? current.custom_fee_msg : current.custom_notice_msg)
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-2.5 sm:p-3">
      <div className="skeuo-card animate-modal-pop w-full max-w-[430px] rounded-[30px] p-4 sm:p-5 max-h-[92dvh] overflow-y-auto phone-scroll">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 mb-1">
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                1. Queue Ready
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
              {isFeeMode
                ? `Fee Reminder Queue (${monthLabel})`
                : isThanksMode
                ? `Thank You Queue (${monthLabel})`
                : "Important Update Queue"}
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

        {/* Progress + Quick Search/Jump Trigger */}
        <div className="skeuo-inset rounded-2xl p-3 mb-3">
          <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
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

          {/* Search & Jump Drawer Toggle */}
          <button
            type="button"
            onClick={() => setPickerOpen((prev) => !prev)}
            className="mt-2.5 w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/85 border border-slate-200/80 text-xs font-bold text-slate-800 hover:bg-white transition"
          >
            <span className="inline-flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-emerald-700" />
              Search / Jump to Any Student ({total})
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform ${
                pickerOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {pickerOpen && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-200/70 space-y-2 animate-tab-enter">
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="Search name, room, or phone..."
                    className="w-full bg-white rounded-xl pl-8 pr-2.5 py-1.5 text-xs text-slate-900 border border-slate-200 outline-none"
                  />
                </div>
                {["all", "pending", "done"].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setPickerFilter(f)}
                    className={`px-2 py-1.5 rounded-lg text-[10px] font-bold uppercase ${
                      pickerFilter === f
                        ? "bg-slate-900 text-white"
                        : "bg-white text-slate-600 border border-slate-200"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <div className="max-h-44 overflow-y-auto phone-scroll space-y-1 pr-1">
                {filteredQueueList.length === 0 ? (
                  <p className="text-[11px] text-slate-400 text-center py-3">
                    No matching students found.
                  </p>
                ) : (
                  filteredQueueList.map(({ student, idx, status }) => {
                    const isActive = idx === index;
                    return (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => {
                          setIndex(idx);
                          setPickerOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left text-xs transition ${
                          isActive
                            ? "bg-slate-900 text-white"
                            : "bg-white/90 hover:bg-white text-slate-800 border border-slate-200/60"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate">
                            {idx + 1}. {student.name}
                            {student.room_no ? ` (Room ${student.room_no})` : ""}
                          </div>
                          <div
                            className={`text-[10px] font-mono ${
                              isActive ? "text-slate-300" : "text-slate-400"
                            }`}
                          >
                            +{student.phone}
                          </div>
                        </div>
                        <span
                          className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                            status === "sent"
                              ? "bg-emerald-100 text-emerald-800"
                              : status === "skipped"
                              ? "bg-amber-100 text-amber-800"
                              : isActive
                              ? "bg-white/20 text-white"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {status}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {batchNote && (
          <div className="mb-3 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-900">
            {batchNote}
          </div>
        )}

        {isFinished ? (
          <div className="text-center py-6">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 mb-3">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">All Messages Complete!</h3>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              Opened WhatsApp for {Object.values(completedMap).filter((s) => s === "sent").length} students,{" "}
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
            <div className="bg-white/90 border border-slate-200/80 rounded-2xl p-3.5 shadow-2xs">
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
                  Message Preview (editable):
                </label>
                <div className="flex items-center gap-2">
                  {attachLink && formLink && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                      <Link2 className="w-3 h-3" /> Link Attached
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-lg hover:bg-slate-50"
                    title="Copy message to paste or forward in WhatsApp"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    {copied ? "Copied!" : "Copy Msg"}
                  </button>
                </div>
              </div>
              <textarea
                rows={5}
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

            {/* Primary Navigation + Glossy Obsidian Send CTA */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={index === 0 || busy}
                onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
                className="w-10 h-11 rounded-full border border-slate-200 bg-white/80 flex items-center justify-center text-slate-600 hover:bg-white disabled:opacity-40 shrink-0"
                title="Previous Student"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => logAndAdvance("skipped")}
                className="px-3.5 h-11 rounded-full border border-slate-200 bg-white/80 text-xs font-semibold text-slate-600 hover:bg-white inline-flex items-center gap-1 shrink-0"
              >
                <SkipForward className="w-3.5 h-3.5" />
                Skip
              </button>

              <button
                type="button"
                disabled={busy || !editableDraft.trim()}
                onClick={() => logAndAdvance("sent")}
                className="flex-1 h-11 skeuo-dark-btn rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 px-3"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send WhatsApp & Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
                <ExternalLink className="w-3 h-3 opacity-70 hidden sm:inline" />
              </button>
            </div>

            {/* Optional 5-Tab Batch Helper (Best on Desktop Chrome when popups are allowed) */}
            {total - completedCount > 1 && (
              <div className="pt-1 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>Desktop browsers can open 5 chats at once:</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleOpenBatch5}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-white border border-slate-200 font-bold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1"
                >
                  <Layers className="w-3 h-3" />
                  Open 5 Tabs
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
