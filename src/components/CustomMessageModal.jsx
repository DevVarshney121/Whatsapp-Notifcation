"use client";

import { useState } from "react";
import { RotateCcw, Sparkles, X } from "lucide-react";

/**
 * Lets the PG owner write an individual custom message for one specific student
 * while the remaining students receive the saved default message.
 */
export default function CustomMessageModal({
  student,
  category, // "fee" | "notice"
  billingMonth,
  defaultMessagePreview,
  onClose,
  onSaved,
}) {
  const existingCustom =
    category === "notice" ? student.custom_notice_msg : student.custom_fee_msg;

  const [text, setText] = useState(existingCustom || defaultMessagePreview || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function saveCustomText(nextText) {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/custom-messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: student.id,
          category,
          billing_month: category === "notice" ? "global" : billingMonth,
          custom_text: nextText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not save custom message.");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
      <div className="skeuo-card animate-modal-pop w-full max-w-[420px] rounded-[30px] p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Custom Message: {student.name}
              </h3>
              <p className="text-[11px] text-slate-500">
                +{student.phone} {student.room_no ? `• Room ${student.room_no}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[11px] text-slate-500 mb-2">
          This custom message will be sent only to <strong>{student.name}</strong>. All other students will receive your saved default message.
        </p>

        {error && (
          <div className="mb-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        <textarea
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a custom message for this student..."
          className="w-full skeuo-inset rounded-2xl p-3.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-amber-500/30"
        />

        <div className="flex flex-wrap gap-1.5 mt-2 mb-4">
          {["{name}", "{room}", "{fee}", "{month}", "{link}"].map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setText((prev) => `${prev}${prev.endsWith(" ") || !prev ? "" : " "}${tag}`)}
              className="text-[11px] font-mono bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded-lg"
            >
              +{tag}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {existingCustom && (
            <button
              type="button"
              disabled={saving}
              onClick={() => saveCustomText("")}
              className="px-3 py-2.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1"
              title="Reset back to default saved message"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Default
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || !text.trim()}
            onClick={() => saveCustomText(text)}
            className="flex-[1.8] skeuo-dark-btn py-2.5 rounded-full text-xs font-semibold"
          >
            {saving ? "Saving..." : "Save Custom Msg"}
          </button>
        </div>
      </div>
    </div>
  );
}
