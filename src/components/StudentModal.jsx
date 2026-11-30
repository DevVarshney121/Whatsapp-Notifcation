"use client";

import { useState } from "react";
import { UserPlus, Users, X } from "lucide-react";

/**
 * Modal for Adding 1 Student, Editing a Student, or Bulk Pasting 50-100+ Students at once.
 * Zero Google Sheets needed — everything goes directly to Supabase backend!
 */
export default function StudentModal({ initialStudent, onClose, onSaved }) {
  const isEditing = Boolean(initialStudent?.id);
  const [mode, setMode] = useState("single"); // "single" | "bulk"
  const [name, setName] = useState(initialStudent?.name || "");
  const [phone, setPhone] = useState(initialStudent?.phone || "");
  const [roomNo, setRoomNo] = useState(initialStudent?.room_no || "");
  const [monthlyFee, setMonthlyFee] = useState(
    initialStudent?.monthly_fee ? String(initialStudent.monthly_fee) : ""
  );
  const [bulkText, setBulkText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSaveSingle(e) {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const res = await fetch("/api/students", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: initialStudent?.id,
          name,
          phone,
          room_no: roomNo,
          monthly_fee: monthlyFee ? Number(monthlyFee) : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Student save nahi ho paya.");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Network error. Dubara try karein.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveBulk(e) {
    e.preventDefault();
    setError("");

    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed = lines.map((line) => {
      const parts = line.split(/[,\t]+/).map((p) => p.trim());
      return {
        name: parts[0] || "",
        phone: parts[1] || "",
        room_no: parts[2] || "",
        monthly_fee: parts[3] ? Number(parts[3]) : 0,
      };
    });

    if (parsed.length === 0) {
      setError("Kam se kam 1 student ki line daalein.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students: parsed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Bulk import fail hua.");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Network error. Dubara try karein.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
      <div className="skeuo-card animate-modal-pop w-full max-w-[420px] rounded-[30px] p-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              {mode === "bulk" ? <Users className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isEditing ? "Edit Student" : "Add PG Students"}
              </h2>
              <p className="text-[11px] text-slate-500">
                {isEditing ? "Student ki details update karein" : "Directly saved in Supabase"}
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

        {/* Single vs Bulk toggle (only when adding new) */}
        {!isEditing && (
          <div className="skeuo-inset p-1 rounded-2xl grid grid-cols-2 gap-1 mb-4">
            <button
              type="button"
              onClick={() => setMode("single")}
              className={`py-2 rounded-xl text-xs font-semibold transition ${
                mode === "single"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              1 Student Add
            </button>
            <button
              type="button"
              onClick={() => setMode("bulk")}
              className={`py-2 rounded-xl text-xs font-semibold transition ${
                mode === "bulk"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Bulk Paste (50+)
            </button>
          </div>
        )}

        {error && (
          <div className="mb-3 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {mode === "single" || isEditing ? (
          <form onSubmit={handleSaveSingle} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Student Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full skeuo-inset rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                WhatsApp Phone Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full skeuo-inset rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Room No. (Optional)
                </label>
                <input
                  type="text"
                  value={roomNo}
                  onChange={(e) => setRoomNo(e.target.value)}
                  placeholder="e.g. 104"
                  className="w-full skeuo-inset rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Monthly Fee ₹ (Optional)
                </label>
                <input
                  type="number"
                  min="0"
                  value={monthlyFee}
                  onChange={(e) => setMonthlyFee(e.target.value)}
                  placeholder="e.g. 8500"
                  className="w-full skeuo-inset rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-[2] skeuo-dark-btn py-2.5 rounded-full text-xs font-semibold"
              >
                {saving ? "Saving..." : isEditing ? "Save Changes" : "Add Student"}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSaveBulk} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Har line me ek student likhein (Name, Number, Room, Fee)
              </label>
              <textarea
                rows={6}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={`Rahul Sharma, 9876543210, 101, 8500\nAmit Verma, 9811122233, 102, 8000\nRohit Kumar, 9988776655`}
                className="w-full skeuo-inset rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Sirf Name aur Phone bhi kaafi hai (Room aur Fee optional hain).
              </p>
            </div>

            <div className="pt-1 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-[2] skeuo-dark-btn py-2.5 rounded-full text-xs font-semibold"
              >
                {saving ? "Importing..." : "Add All Students"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
