"use client";

import { useState } from "react";
import {
  Check,
  CheckCheck,
  Edit3,
  Link2,
  Megaphone,
  RotateCcw,
  Save,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import { buildPersonalizedMessage } from "@/lib/whatsapp";
import { formatMonthLabel } from "@/lib/months";

/**
 * Reusable Message Composer & Audience Selector for BOTH:
 * - "fee" mode: Monthly Fee Reminder + Form Link + Unpaid Students (10 custom, 40 same!)
 * - "notice" mode: Important PG Updates/Notices (All Students OR Selected Students!)
 */
export default function MessageComposerTab({
  mode, // "fee" | "notice"
  month,
  students,
  settings,
  onSaveSettings,
  onOpenCustomModal,
  onResetAllCustom,
  onStartQueue,
}) {
  const isFee = mode === "fee";
  const monthLabel = formatMonthLabel(month);

  // Target list: Fee mode targets Unpaid students; Notice mode targets All active students
  const baseStudents = isFee
    ? students.filter((s) => s.fee_status === "unpaid")
    : students;

  const [templateText, setTemplateText] = useState(
    isFee ? settings?.fee_message_template || "" : settings?.notice_message_template || ""
  );
  const [linkText, setLinkText] = useState(
    isFee ? settings?.fee_form_link || "" : settings?.notice_link || ""
  );
  const [attachLink, setAttachLink] = useState(
    isFee ? Boolean(settings?.attach_fee_link) : Boolean(settings?.attach_notice_link)
  );
  const [autoPrefixName, setAutoPrefixName] = useState(
    settings?.auto_prefix_name !== false
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [excludedIds, setExcludedIds] = useState(() => new Set());

  async function handleSaveMessage() {
    setSaving(true);
    setSavedNotice("");
    const payload = isFee
      ? {
          fee_message_template: templateText,
          fee_form_link: linkText,
          attach_fee_link: attachLink,
          auto_prefix_name: autoPrefixName,
        }
      : {
          notice_message_template: templateText,
          notice_link: linkText,
          attach_notice_link: attachLink,
          auto_prefix_name: autoPrefixName,
        };

    const ok = await onSaveSettings(payload);
    setSaving(false);
    if (ok) {
      setSavedNotice("Message & Link saved!");
      setTimeout(() => setSavedNotice(""), 2500);
    }
  }

  function toggleStudentSelection(id) {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const filteredStudents = baseStudents.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.phone.includes(q) ||
      (s.room_no || "").toLowerCase().includes(q)
    );
  });

  const selectedList = baseStudents.filter((s) => !excludedIds.has(s.id));
  const customCount = baseStudents.filter((s) =>
    Boolean(isFee ? s.custom_fee_msg : s.custom_notice_msg)
  ).length;

  const sampleStudent = selectedList[0] ||
    baseStudents[0] || { name: "Rahul", room_no: "104", monthly_fee: 8500 };

  const samplePreview = buildPersonalizedMessage({
    student: sampleStudent,
    defaultTemplate: templateText,
    customText: "",
    monthLabel,
    formLink: linkText,
    attachLink,
    autoPrefixName,
  });

  return (
    <div className="space-y-4 pb-28">
      {/* Section Header Card */}
      <div className="skeuo-card rounded-[24px] p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center border ${
                isFee
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-indigo-50 border-indigo-200 text-indigo-700"
              }`}
            >
              {isFee ? <Send className="w-4 h-4" /> : <Megaphone className="w-4 h-4" />}
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {isFee ? `Monthly Fee Message (${monthLabel})` : "Important Update / Notice"}
              </h2>
              <p className="text-[11px] text-slate-500">
                {isFee
                  ? "Save karein — sabhi Unpaid students ko unke naam ke saath jayega"
                  : "All ya selected students ko important notice bhejein"}
              </p>
            </div>
          </div>
        </div>

        {/* Message Textbox */}
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          {isFee ? "Default Fee Reminder Message" : "Default Update / Notice Message"}
        </label>
        <textarea
          rows={4}
          value={templateText}
          onChange={(e) => setTemplateText(e.target.value)}
          placeholder="Apna WhatsApp message yahan likhein..."
          className="w-full skeuo-inset rounded-2xl p-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/30"
        />

        {/* Quick Variable Chips */}
        <div className="flex flex-wrap items-center gap-1.5 mt-2">
          <span className="text-[10px] font-semibold text-slate-400 mr-1">Insert:</span>
          {[
            { tag: "{name}", label: "Name" },
            { tag: "{month}", label: "Month" },
            { tag: "{room}", label: "Room" },
            { tag: "{fee}", label: "Fee ₹" },
            { tag: "{link}", label: "Link" },
          ].map((item) => (
            <button
              key={item.tag}
              type="button"
              onClick={() =>
                setTemplateText(
                  (prev) => `${prev}${prev.endsWith(" ") || !prev ? "" : " "}${item.tag}`
                )
              }
              className="text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded-lg"
            >
              +{item.label}
            </button>
          ))}
        </div>

        {/* Clickable Form / Payment Link Input */}
        <div className="mt-3 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between mb-1.5">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
              <Link2 className="w-3.5 h-3.5 text-emerald-700" />
              Form / Payment Link (Student click karke open karega)
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={attachLink}
                onChange={(e) => setAttachLink(e.target.checked)}
                className="accent-emerald-700 w-3.5 h-3.5"
              />
              <span className="text-[11px] font-semibold text-slate-600">Attach Link</span>
            </label>
          </div>
          <input
            type="url"
            value={linkText}
            onChange={(e) => setLinkText(e.target.value)}
            placeholder="https://forms.gle/... ya apna payment form link daalein"
            className="w-full skeuo-inset rounded-xl px-3 py-2 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>

        {/* Auto-Prefix Student Name Toggle + Save Button */}
        <div className="mt-3 flex items-center justify-between gap-2 flex-wrap">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={autoPrefixName}
              onChange={(e) => setAutoPrefixName(e.target.checked)}
              className="accent-emerald-700 w-3.5 h-3.5"
            />
            <span className="text-[11px] font-medium text-slate-600">
              Har message me Student Name auto lagayein
            </span>
          </label>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveMessage}
            className="skeuo-green-btn px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Saving..." : "Save Message"}
          </button>
        </div>

        {savedNotice && (
          <p className="text-xs font-semibold text-emerald-700 mt-2 flex items-center gap-1">
            <Check className="w-3.5 h-3.5" /> {savedNotice}
          </p>
        )}

        {/* Live Sample Preview */}
        <div className="mt-3 skeuo-inset rounded-2xl p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            Sample WhatsApp Preview ({sampleStudent.name}):
          </p>
          <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
            {samplePreview || "Upar message likhein..."}
          </p>
        </div>
      </div>

      {/* Custom Per-Student Overrides + Selection Card ("10 ko alag, baaki 40 ko same") */}
      <div className="skeuo-card rounded-[24px] p-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {isFee
                ? `Unpaid Students (${baseStudents.length})`
                : `Select Students (${selectedList.length}/${baseStudents.length})`}
            </h3>
            <p className="text-[11px] text-slate-500">
              Kisi bhi student ke aage <strong>Custom</strong> dabakar uska alag message set karein!
            </p>
          </div>
          {customCount > 0 && (
            <button
              type="button"
              onClick={() => onResetAllCustom(mode)}
              className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Reset {customCount} Custom
            </button>
          )}
        </div>

        {/* Search + Select All / Clear */}
        <div className="flex items-center gap-2 mb-3">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Name, number ya room search..."
              className="w-full skeuo-inset rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setExcludedIds(new Set())}
            className="text-[11px] font-semibold px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setExcludedIds(new Set(baseStudents.map((s) => s.id)))}
            className="text-[11px] font-semibold px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            None
          </button>
        </div>

        {/* Student List */}
        {filteredStudents.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-400">
            {isFee
              ? "Is month koi unpaid student nahi bacha!"
              : "Abhi koi student add nahi hai. Fees tab se student add karein."}
          </div>
        ) : (
          <div className="space-y-2 max-h-[300px] overflow-y-auto phone-scroll pr-1">
            {filteredStudents.map((student) => {
              const checked = !excludedIds.has(student.id);
              const customMsg = isFee ? student.custom_fee_msg : student.custom_notice_msg;
              const isCustom = Boolean(customMsg);
              const sentAt = isFee ? student.last_fee_sent_at : student.last_notice_sent_at;

              return (
                <div
                  key={student.id}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-2xl border transition ${
                    checked
                      ? "bg-white border-slate-200/90 shadow-2xs"
                      : "bg-slate-50/70 border-transparent opacity-70"
                  }`}
                >
                  <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStudentSelection(student.id)}
                      className="accent-slate-900 w-4 h-4 rounded shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {student.name}
                        </span>
                        {isCustom && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 shrink-0">
                            <Sparkles className="w-2.5 h-2.5" />
                            Custom
                          </span>
                        )}
                        {sentAt && (
                          <span
                            className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-700 shrink-0"
                            title={`Sent: ${new Date(sentAt).toLocaleString("en-IN")}`}
                          >
                            <CheckCheck className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono truncate">
                        +{student.phone}
                        {student.room_no ? ` • Rm ${student.room_no}` : ""}
                      </p>
                    </div>
                  </label>

                  <button
                    type="button"
                    onClick={() => onOpenCustomModal(student, mode, samplePreview)}
                    className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 transition ${
                      isCustom
                        ? "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <Edit3 className="w-3 h-3" />
                    {isCustom ? "Edit Custom" : "Custom"}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Primary Launch Queue CTA */}
        <button
          type="button"
          disabled={selectedList.length === 0}
          onClick={() => onStartQueue(selectedList, mode)}
          className="mt-4 w-full skeuo-dark-btn py-3.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-40"
        >
          <Send className="w-3.5 h-3.5" />
          Start WhatsApp Queue ({selectedList.length} Students)
          {customCount > 0 ? ` • ${customCount} Custom` : ""}
        </button>
      </div>
    </div>
  );
}
