"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Edit3,
  MessageSquare,
  Pencil,
  Search,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  UserPlus,
  Users,
} from "lucide-react";
import { formatMonthLabel } from "@/lib/months";
import { buildPersonalizedMessage } from "@/lib/whatsapp";

/**
 * Tab 1: Monthly Fee Status (Unpaid List vs Submitted Fees List) + Add/Manage Students.
 */
export default function FeesTab({
  month,
  students,
  settings,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onTogglePayment,
  onStartFeeQueue,
  onOpenCustomModal,
}) {
  const [listView, setListView] = useState("unpaid"); // "unpaid" | "paid"
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);

  const monthLabel = formatMonthLabel(month);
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

  return (
    <div className="space-y-3.5 pb-28">
      {/* Tactile Glass KPI Cards (Inspired by Reference Images 3 & 4) */}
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

        <div className="skeuo-card rounded-[20px] p-3 text-left">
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

      {/* Quick 1-Click Send Fee Reminders CTA */}
      {unpaidStudents.length > 0 && (
        <div className="skeuo-card rounded-[22px] p-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-900">
              {unpaidStudents.length} Students ki {monthLabel} fee pending hai
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              2–5 min me sabko alag-alag WhatsApp message bhejein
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
            placeholder="Student name ya number search..."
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

      {/* Student Cards List */}
      {filteredList.length === 0 ? (
        <div className="skeuo-card rounded-[24px] p-8 text-center">
          <p className="text-sm font-bold text-slate-700">
            {students.length === 0
              ? "Abhi koi student add nahi hai"
              : listView === "unpaid"
              ? `Wah! ${monthLabel} me sabhi students ki fee submit ho gayi!`
              : `${monthLabel} me abhi kisi ki fee submit mark nahi hui`}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {students.length === 0
              ? "Upar '+ Add' button dabakar apna pehla student ya 50+ students ek saath add karein."
              : "Switch tabs ya search filter check karein."}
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
                        Rm {student.room_no}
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

                  <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400">
                    {isPaid && student.paid_at && (
                      <span className="text-emerald-700 font-semibold">
                        Paid on {new Date(student.paid_at).toLocaleDateString("en-IN")}
                      </span>
                    )}
                    {!isPaid && student.last_fee_sent_at && (
                      <span className="text-emerald-700 font-semibold">
                        Reminded{" "}
                        {new Date(student.last_fee_sent_at).toLocaleDateString("en-IN")}
                      </span>
                    )}

                    {/* Quick Icon Controls */}
                    {!isPaid && (
                      <button
                        type="button"
                        onClick={() => onOpenCustomModal(student, "fee", defaultPreview)}
                        className="text-slate-500 hover:text-amber-700 inline-flex items-center gap-0.5 font-semibold"
                        title="Is student ke liye alag message set karein"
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

                {/* 1-Click Paid / Undo Button */}
                {isPaid ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handlePaymentClick(student, "unpaid")}
                    className="shrink-0 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-600 inline-flex items-center gap-1"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    {isBusy ? "..." : "Unpaid"}
                  </button>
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
