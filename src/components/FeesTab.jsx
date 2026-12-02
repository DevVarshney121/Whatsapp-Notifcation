"use client";

import { useState } from "react";
import {
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Edit3,
  FileImage,
  FileText,
  HeartHandshake,
  MessageSquare,
  Pencil,
  Save,
  Search,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Undo2,
  UserPlus,
  Users,
} from "lucide-react";
import { formatMonthLabel } from "@/lib/months";
import { buildPersonalizedMessage } from "@/lib/whatsapp";
import { exportFeeReportImage, exportFeeReportPDF } from "@/lib/exportReport";

/**
 * Tab 1: Monthly Fee Status (Unpaid List vs Submitted Fees List) + Owner PDF/Image Export + Add Students.
 */
export default function FeesTab({
  month,
  students,
  settings,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onTogglePayment,
  onSaveSettings,
  onSendThanksOne,
  onStartFeeQueue,
  onOpenCustomModal,
}) {
  const defaultThanksTemplate =
    "Hello {name},\n\nThank you for submitting your PG Hostel fee ({fee}) for {month} (Room {room}). Your payment has been received and recorded.\n\nWarm regards,\n{pg}";

  const [listView, setListView] = useState("unpaid"); // "unpaid" | "paid"
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [thanksBusyId, setThanksBusyId] = useState(null);
  const [editingThanks, setEditingThanks] = useState(false);
  const [thanksDraft, setThanksDraft] = useState(
    settings?.thanks_message_template || defaultThanksTemplate
  );
  const [savingThanks, setSavingThanks] = useState(false);
  const [thanksSavedMsg, setThanksSavedMsg] = useState("");
  const [exportFilter, setExportFilter] = useState("both"); // "both" | "unpaid" | "paid"
  const [exportBusy, setExportBusy] = useState("");
  const [exportNote, setExportNote] = useState("");

  const monthLabel = formatMonthLabel(month);
  const pgName = settings?.pg_name || "The Elite Stay PG";
  const unpaidStudents = students.filter((s) => s.fee_status === "unpaid");
  const paidStudents = students.filter((s) => s.fee_status === "paid");

  const totalPendingAmount = unpaidStudents.reduce(
    (sum, s) => sum + (Number(s.monthly_fee) || 0),
    0
  );
  const totalCollectedAmount = paidStudents.reduce(
    (sum, s) => sum + (Number(s.amount_paid) || Number(s.monthly_fee) || 0),
    0
  );

  const activeList = listView === "unpaid" ? unpaidStudents : paidStudents;
  const filteredList = activeList.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.phone.includes(q) ||
      (s.room_no || "").toLowerCase().includes(q)
    );
  });

  async function handlePaymentClick(student, nextStatus) {
    setBusyId(student.id);
    try {
      await onTogglePayment(student, nextStatus);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveThanksTemplate() {
    if (!onSaveSettings) return;
    setSavingThanks(true);
    setThanksSavedMsg("");
    const ok = await onSaveSettings({ thanks_message_template: thanksDraft });
    setSavingThanks(false);
    if (ok) {
      setThanksSavedMsg("Saved!");
      setEditingThanks(false);
      setTimeout(() => setThanksSavedMsg(""), 2500);
    }
  }

  async function handleSendThanksClick(student) {
    if (!onSendThanksOne) return;
    setThanksBusyId(student.id);
    try {
      const msg = buildPersonalizedMessage({
        student,
        defaultTemplate: settings?.thanks_message_template || thanksDraft || defaultThanksTemplate,
        customText: "",
        monthLabel,
        formLink: "",
        attachLink: false,
        autoPrefixName: settings?.auto_prefix_name !== false,
        pgName,
      });
      await onSendThanksOne(student, msg);
    } finally {
      setThanksBusyId(null);
    }
  }

  async function runExport(type, shareFirst = false) {
    if (students.length === 0 || exportBusy) return;
    setExportBusy(`${type}-${shareFirst ? "share" : "dl"}`);
    setExportNote("");
    try {
      const args = { pgName, month, monthLabel, students, filter: exportFilter, shareFirst };
      const result =
        type === "pdf" ? await exportFeeReportPDF(args) : await exportFeeReportImage(args);
      if (result === "shared") setExportNote("Shared successfully!");
      else if (result === "downloaded")
        setExportNote(type === "pdf" ? "PDF downloaded!" : "Image downloaded!");
      setTimeout(() => setExportNote(""), 3000);
    } catch {
      setExportNote("Export failed. Please try again.");
    } finally {
      setExportBusy("");
    }
  }

  return (
    <div className="space-y-3.5 pb-6">
      {/* Tactile Glass KPI Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => setListView("unpaid")}
          className={`skeuo-card rounded-[22px] p-3 text-left hover:-translate-y-0.5 active:scale-[0.98] ${
            listView === "unpaid" ? "ring-2 ring-rose-500/40" : ""
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Unpaid
          </span>
          <div className="text-xl font-extrabold text-slate-900 mt-1">
            {unpaidStudents.length}
          </div>
          <div className="text-[10px] font-medium text-slate-500 truncate">
            {totalPendingAmount > 0 ? `₹${totalPendingAmount.toLocaleString("en-IN")}` : "Pending"}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setListView("paid")}
          className={`skeuo-card rounded-[22px] p-3 text-left hover:-translate-y-0.5 active:scale-[0.98] ${
            listView === "paid" ? "ring-2 ring-emerald-500/40" : ""
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Submitted
          </span>
          <div className="text-xl font-extrabold text-slate-900 mt-1">
            {paidStudents.length}
          </div>
          <div className="text-[10px] font-medium text-slate-500 truncate">
            {totalCollectedAmount > 0 ? `₹${totalCollectedAmount.toLocaleString("en-IN")}` : "Paid"}
          </div>
        </button>

        <div className="skeuo-card rounded-[22px] p-3 text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Users className="w-3 h-3" /> Total
          </span>
          <div className="text-xl font-extrabold text-slate-900 mt-1">
            {students.length}
          </div>
          <div className="text-[10px] font-medium text-slate-500 truncate">
            PG Students
          </div>
        </div>
      </div>

      {/* Owner Report Card: Export Dynamic PDF / Image (Paid + Unpaid) */}
      {students.length > 0 && (
        <div className="skeuo-card rounded-[22px] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-slate-900">
                Owner Report ({monthLabel})
              </p>
              <p className="text-[10px] text-slate-500">
                Export Name, Phone, Room & Monthly Fee as PDF or Image
              </p>
            </div>
            {exportNote && (
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                {exportNote}
              </span>
            )}
          </div>

          <div className="skeuo-inset p-1 rounded-xl grid grid-cols-3 gap-1">
            {[
              { id: "both", label: `Both (${students.length})` },
              { id: "unpaid", label: `Unpaid (${unpaidStudents.length})` },
              { id: "paid", label: `Paid (${paidStudents.length})` },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setExportFilter(opt.id)}
                className={`py-1.5 rounded-lg text-[11px] font-bold transition ${
                  exportFilter === opt.id
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={Boolean(exportBusy)}
              onClick={() => runExport("pdf", false)}
              className="py-2 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-rose-800 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition active:scale-95"
            >
              <FileText className="w-3.5 h-3.5" />
              {exportBusy === "pdf-dl" ? "..." : "PDF"}
            </button>

            <button
              type="button"
              disabled={Boolean(exportBusy)}
              onClick={() => runExport("img", false)}
              className="py-2 px-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 text-indigo-800 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition active:scale-95"
            >
              <FileImage className="w-3.5 h-3.5" />
              {exportBusy === "img-dl" ? "..." : "Image"}
            </button>

            <button
              type="button"
              disabled={Boolean(exportBusy)}
              onClick={() => runExport("pdf", true)}
              className="skeuo-dark-btn py-2 px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5"
              title="Share PDF directly with the Owner via WhatsApp"
            >
              <Share2 className="w-3.5 h-3.5" />
              {exportBusy === "pdf-share" ? "..." : "Share"}
            </button>
          </div>
        </div>
      )}

      {/* Quick 1-Click Send Fee Reminders CTA */}
      {unpaidStudents.length > 0 && (
        <div className="skeuo-card rounded-[22px] p-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-900">
              {unpaidStudents.length} {unpaidStudents.length === 1 ? "student has" : "students have"} pending fees for {monthLabel}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              Send personalized WhatsApp reminders with quick search & jump
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartFeeQueue(unpaidStudents, "fee")}
            className="skeuo-dark-btn shrink-0 px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            Send ({unpaidStudents.length})
          </button>
        </div>
      )}

      {/* Search + Add Student */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, or room..."
            className="w-full skeuo-card rounded-2xl pl-9 pr-3 py-2.5 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>
        <button
          type="button"
          onClick={onAddStudent}
          className="skeuo-green-btn px-3.5 py-2.5 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          Add
        </button>
      </div>

      {/* Unpaid vs Submitted Fees Segmented Control */}
      <div className="skeuo-inset p-1 rounded-2xl grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setListView("unpaid")}
          className={`py-2 rounded-xl text-xs font-bold transition ${
            listView === "unpaid"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Unpaid List ({unpaidStudents.length})
        </button>
        <button
          type="button"
          onClick={() => setListView("paid")}
          className={`py-2 rounded-xl text-xs font-bold transition ${
            listView === "paid"
              ? "bg-white text-emerald-800 shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Submitted Fees ({paidStudents.length})
        </button>
      </div>

      {/* Submitted Fees Only: Thank-You Message Bar (1-by-1 or Queue) */}
      {listView === "paid" && paidStudents.length > 0 && (
        <div className="skeuo-card rounded-[22px] p-3.5 space-y-2.5 animate-tab-enter">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                <HeartHandshake className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 truncate">
                  Fee Receipt / Thank You ({monthLabel})
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  Send &quot;Thanks for submitting fees&quot; one by one
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setThanksDraft(settings?.thanks_message_template || defaultThanksTemplate);
                  setEditingThanks((prev) => !prev);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1"
              >
                <Edit3 className="w-3 h-3" />
                {editingThanks ? "Close" : "Edit Msg"}
              </button>
              <button
                type="button"
                onClick={() => onStartFeeQueue(paidStudents, "thanks")}
                className="skeuo-dark-btn px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Send className="w-3 h-3" />
                Queue ({paidStudents.length})
              </button>
            </div>
          </div>

          {thanksSavedMsg && (
            <p className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Thank-you message {thanksSavedMsg.toLowerCase()}
            </p>
          )}

          {editingThanks && (
            <div className="pt-2 border-t border-slate-200/70 space-y-2 animate-tab-enter">
              <textarea
                rows={4}
                value={thanksDraft}
                onChange={(e) => setThanksDraft(e.target.value)}
                placeholder="Write your thank-you message..."
                className="w-full skeuo-inset rounded-xl p-2.5 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex flex-wrap gap-1">
                  {["{name}", "{month}", "{fee}", "{room}", "{pg}"].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setThanksDraft((prev) => `${prev}${prev.endsWith(" ") || !prev ? "" : " "}${tag}`)
                      }
                      className="text-[10px] font-mono bg-slate-100 hover:bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded-md"
                    >
                      +{tag}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={savingThanks}
                  onClick={handleSaveThanksTemplate}
                  className="skeuo-green-btn px-3.5 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1"
                >
                  <Save className="w-3 h-3" />
                  {savingThanks ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Student Cards List */}
      {filteredList.length === 0 ? (
        <div className="skeuo-card rounded-[24px] p-8 text-center">
          <p className="text-sm font-bold text-slate-700">
            {students.length === 0
              ? "No students added yet"
              : listView === "unpaid"
              ? `All students have submitted their fees for ${monthLabel}!`
              : `No fees marked as paid for ${monthLabel} yet`}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {students.length === 0
              ? "Tap '+ Add' above to add a student or bulk paste 50+ students at once."
              : "Try switching tabs or clearing your search filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredList.map((student) => {
            const isPaid = student.fee_status === "paid";
            const isBusy = busyId === student.id;
            const hasCustom = Boolean(student.custom_fee_msg);

            const defaultPreview = buildPersonalizedMessage({
              student,
              defaultTemplate: settings?.fee_message_template || "",
              customText: "",
              monthLabel,
              formLink: settings?.fee_form_link || "",
              attachLink: Boolean(settings?.attach_fee_link),
              autoPrefixName: settings?.auto_prefix_name !== false,
            });

            return (
              <div
                key={student.id}
                className="skeuo-card rounded-[22px] p-3.5 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="text-sm font-extrabold text-slate-900 truncate">
                      {student.name}
                    </h3>
                    {student.room_no && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        Room {student.room_no}
                      </span>
                    )}
                    {hasCustom && !isPaid && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        <Sparkles className="w-2.5 h-2.5" /> Custom
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    +{student.phone}
                    {Number(student.monthly_fee) > 0 && (
                      <span className="font-sans font-semibold text-slate-700">
                        {" "}• ₹{Number(student.monthly_fee).toLocaleString("en-IN")}
                      </span>
                    )}
                  </p>

                  <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400 flex-wrap">
                    {isPaid && student.paid_at && (
                      <span className="text-emerald-700 font-semibold">
                        Paid on {new Date(student.paid_at).toLocaleDateString("en-IN")}
                      </span>
                    )}
                    {isPaid && student.last_thanks_sent_at && (
                      <span className="text-amber-700 font-semibold inline-flex items-center gap-0.5">
                        <CheckCheck className="w-3 h-3" /> Thanked
                      </span>
                    )}
                    {!isPaid && student.last_fee_sent_at && (
                      <span className="text-emerald-700 font-semibold">
                        Reminded{" "}
                        {new Date(student.last_fee_sent_at).toLocaleDateString("en-IN")}
                      </span>
                    )}

                    {!isPaid && (
                      <button
                        type="button"
                        onClick={() => onOpenCustomModal(student, "fee", defaultPreview)}
                        className="text-slate-500 hover:text-amber-700 inline-flex items-center gap-0.5 font-semibold"
                        title="Set a custom message for this student"
                      >
                        <MessageSquare className="w-3 h-3" />
                        {hasCustom ? "Edit Custom" : "Custom Msg"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onEditStudent(student)}
                      className="text-slate-400 hover:text-slate-800 inline-flex items-center gap-0.5"
                      title="Edit student"
                    >
                      <Pencil className="w-3 h-3" /> Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteStudent(student)}
                      className="text-slate-400 hover:text-rose-600 inline-flex items-center gap-0.5"
                      title="Delete student"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {isPaid ? (
                  <div className="shrink-0 flex flex-col items-end gap-1.5">
                    <button
                      type="button"
                      disabled={thanksBusyId === student.id}
                      onClick={() => handleSendThanksClick(student)}
                      className="skeuo-green-btn px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1"
                      title="Send Thank You message on WhatsApp"
                    >
                      <Send className="w-3 h-3" />
                      {thanksBusyId === student.id
                        ? "..."
                        : student.last_thanks_sent_at
                        ? "Resend Thanks"
                        : "Send Thanks"}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handlePaymentClick(student, "unpaid")}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[10px] font-bold text-slate-500 inline-flex items-center gap-1"
                    >
                      <Undo2 className="w-3 h-3" />
                      {isBusy ? "..." : "Mark Unpaid"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handlePaymentClick(student, "paid")}
                    className="shrink-0 skeuo-green-btn px-3 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isBusy ? "..." : "Mark Paid"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
