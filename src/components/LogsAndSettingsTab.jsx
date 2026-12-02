"use client";

import { useState } from "react";
import {
  Check,
  Database,
  History,
  KeyRound,
  Laptop,
  Lock,
  RotateCcw,
  Save,
  Smartphone,
} from "lucide-react";
import { formatMonthLabel } from "@/lib/months";

/**
 * Tab 4: Sent WhatsApp Activity Logs + App Settings + Change 4-Digit PIN.
 */
export default function LogsAndSettingsTab({
  month,
  logs,
  settings,
  onSaveSettings,
  onResetMonth,
  onLockApp,
}) {
  const [pgName, setPgName] = useState(settings?.pg_name || "The Elite Stay PG");
  const [whatsappMode, setWhatsappMode] = useState(settings?.whatsapp_mode || "web");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  // Change PIN form state
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [pinBusy, setPinBusy] = useState(false);
  const [pinMsg, setPinMsg] = useState("");
  const [pinErr, setPinErr] = useState("");

  const monthLabel = formatMonthLabel(month);

  async function handleSave() {
    setSaving(true);
    setSavedMsg("");
    const ok = await onSaveSettings({
      pg_name: pgName.trim() || "The Elite Stay PG",
      whatsapp_mode: whatsappMode,
    });
    setSaving(false);
    if (ok) {
      setSavedMsg("Settings saved!");
      setTimeout(() => setSavedMsg(""), 2500);
    }
  }

  async function handleChangePin(e) {
    e.preventDefault();
    setPinBusy(true);
    setPinMsg("");
    setPinErr("");
    try {
      const res = await fetch("/api/auth/change-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current_pin: currentPin, new_pin: newPin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinErr(data?.error || "Could not update PIN.");
        return;
      }
      setPinMsg(data?.message || "PIN updated successfully!");
      setCurrentPin("");
      setNewPin("");
      setTimeout(() => setPinMsg(""), 3000);
    } catch {
      setPinErr("Network error. Please try again.");
    } finally {
      setPinBusy(false);
    }
  }

  return (
    <div className="space-y-4 pb-6">
      {/* App Settings Card */}
      <div className="skeuo-card rounded-[24px] p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">App Settings</h2>
            <p className="text-[11px] text-slate-500">WhatsApp launch mode and PG details</p>
          </div>
          <button
            type="button"
            onClick={onLockApp}
            className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1"
          >
            <Lock className="w-3.5 h-3.5" /> Lock
          </button>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            PG / Hostel Name
          </label>
          <input
            type="text"
            value={pgName}
            onChange={(e) => setPgName(e.target.value)}
            className="w-full skeuo-inset rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
            How should WhatsApp open?
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setWhatsappMode("web")}
              className={`p-3 rounded-2xl border text-left transition ${
                whatsappMode === "web"
                  ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                  : "bg-white border-slate-200 text-slate-600"
              }`}
            >
              <Smartphone className="w-4 h-4 mb-1" />
              <div className="text-xs font-bold">WhatsApp Web</div>
              <div className="text-[10px] opacity-75">Browser tab (wa.me)</div>
            </button>

            <button
              type="button"
              onClick={() => setWhatsappMode("desktop")}
              className={`p-3 rounded-2xl border text-left transition ${
                whatsappMode === "desktop"
                  ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                  : "bg-white border-slate-200 text-slate-600"
              }`}
            >
              <Laptop className="w-4 h-4 mb-1" />
              <div className="text-xs font-bold">Desktop App</div>
              <div className="text-[10px] opacity-75">Fastest (no new tabs)</div>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          {savedMsg ? (
            <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> {savedMsg}
            </span>
          ) : (
            <span className="text-[11px] text-emerald-700 font-medium inline-flex items-center gap-1">
              <Database className="w-3.5 h-3.5" /> Supabase Auto-Keep-Alive Active
            </span>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="skeuo-dark-btn px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Saving..." : "Save"}
          </button>
        </div>

        {/* Reset Month Utility */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-slate-800">Reset {monthLabel}</p>
            <p className="text-[10px] text-slate-500">
              Mark all students as Unpaid again for this month
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 bg-rose-50 text-[11px] font-bold inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          ) : (
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-[11px] font-semibold"
              >
                No
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onResetMonth();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-bold"
              >
                Confirm
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Change 4-Digit PIN Card */}
      <form onSubmit={handleChangePin} className="skeuo-card rounded-[24px] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-slate-700" />
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Change App PIN</h3>
            <p className="text-[10px] text-slate-500">
              Registered OTP Phone: +91 8006234586
            </p>
          </div>
        </div>

        {pinErr && (
          <p className="text-xs font-medium text-rose-600 bg-rose-50 px-3 py-1.5 rounded-xl">
            {pinErr}
          </p>
        )}
        {pinMsg && (
          <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl">
            {pinMsg}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            required
            value={currentPin}
            onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ""))}
            placeholder="Current PIN"
            className="skeuo-inset rounded-xl px-3 py-2 text-xs font-mono text-slate-900 outline-none"
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            required
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
            placeholder="New 4-digit PIN"
            className="skeuo-inset rounded-xl px-3 py-2 text-xs font-mono text-slate-900 outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={pinBusy}
          className="w-full skeuo-green-btn py-2.5 rounded-full text-xs font-bold"
        >
          {pinBusy ? "Updating PIN..." : "Update 4-Digit PIN"}
        </button>
      </form>

      {/* WhatsApp Logs Card */}
      <div className="skeuo-card rounded-[24px] p-4">
        <div className="flex items-center gap-2 mb-3">
          <History className="w-4 h-4 text-slate-700" />
          <h3 className="text-sm font-extrabold text-slate-900">
            Recent WhatsApp Activity ({logs.length})
          </h3>
        </div>

        {logs.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">
            No WhatsApp reminders or updates have been sent yet.
          </p>
        ) : (
          <div className="space-y-2 max-h-[340px] overflow-y-auto phone-scroll pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className="skeuo-inset rounded-2xl p-3 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-900">
                      {log.student_name}
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full ${
                        log.category === "fee"
                          ? "bg-emerald-100 text-emerald-800"
                          : log.category === "thanks"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-indigo-100 text-indigo-800"
                      }`}
                    >
                      {log.category === "fee"
                        ? "Fee"
                        : log.category === "thanks"
                        ? "Thanks"
                        : "Update"}
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full ${
                        log.status === "sent"
                          ? "bg-slate-900 text-white"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {log.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-2 mt-1">
                    {log.message_text}
                  </p>
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                  {new Date(log.sent_at).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
