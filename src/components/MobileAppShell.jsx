"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  History,
  Megaphone,
  MessageCircle,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { getCurrentMonthKey } from "@/lib/months";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import PinLockScreen from "./PinLockScreen";
import MonthDropdown from "./MonthDropdown";
import FeesTab from "./FeesTab";
import MessageComposerTab from "./MessageComposerTab";
import LogsAndSettingsTab from "./LogsAndSettingsTab";
import StudentModal from "./StudentModal";
import CustomMessageModal from "./CustomMessageModal";
import QueueModal from "./QueueModal";

/**
 * Centered Mobile App Shell on Desktop (max-w-[440px] phone frame)
 * with tactile Skeuomorphic cards, Month Pill Dropdown, and Floating Dark Bottom Dock.
 */
export default function MobileAppShell({ initialAuthenticated }) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [activeTab, setActiveTab] = useState("fees"); // "fees" | "fee_msg" | "updates" | "logs"
  const [month, setMonth] = useState(() => getCurrentMonthKey());
  const [loading, setLoading] = useState(initialAuthenticated);
  const [error, setError] = useState("");

  const [settings, setSettings] = useState(null);
  const [students, setStudents] = useState([]);
  const [logs, setLogs] = useState([]);

  // Modals
  const [studentModal, setStudentModal] = useState(null); // null | { mode: "add" } | { mode: "edit", student }
  const [customModal, setCustomModal] = useState(null); // null | { student, category, preview }
  const [queueModal, setQueueModal] = useState(null); // null | { students, category }

  const fetchDashboardData = useCallback(async (targetMonth) => {
    try {
      const res = await fetch(`/api/dashboard?month=${encodeURIComponent(targetMonth)}`);
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to load data.");
        return;
      }
      setError("");
      setSettings(data.settings);
      setStudents(data.students || []);
      setLogs(data.logs || []);
    } catch {
      setError("Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshDashboard = useCallback(
    async (targetMonth = month) => {
      setLoading(true);
      await fetchDashboardData(targetMonth);
    },
    [month, fetchDashboardData]
  );

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    fetch(`/api/dashboard?month=${encodeURIComponent(month)}`)
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          setAuthenticated(false);
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data?.error || "Failed to load data.");
        } else {
          setError("");
          setSettings(data.settings);
          setStudents(data.students || []);
          setLogs(data.logs || []);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Could not connect to the server.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authenticated, month]);

  async function handleSaveSettings(updates) {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error || "Failed to save settings.");
      return false;
    }
    setSettings(data.settings);
    return true;
  }

  async function handleTogglePayment(student, status) {
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        student_id: student.id,
        billing_month: month,
        status,
        amount_paid: status === "paid" ? Number(student.monthly_fee || 0) : 0,
      }),
    });
    if (res.ok) {
      await refreshDashboard(month);
    }
  }

  async function handleDeleteStudent(student) {
    const confirmed = window.confirm(`Are you sure you want to remove ${student.name} from the list?`);
    if (!confirmed) return;
    const res = await fetch(`/api/students?id=${student.id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshDashboard(month);
    }
  }

  async function handleResetAllCustom(category) {
    const targetMonth = category === "notice" ? "global" : month;
    const res = await fetch(
      `/api/custom-messages?category=${category}&billing_month=${encodeURIComponent(targetMonth)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      await refreshDashboard(month);
    }
  }

  async function handleResetMonth() {
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset_month", billing_month: month }),
    });
    if (res.ok) {
      await refreshDashboard(month);
    }
  }

  async function handleSendThanksOne(student, messageText) {
    const mode = settings?.whatsapp_mode || "web";
    const url = buildWhatsAppUrl(student.phone, messageText, mode);
    if (url) {
      window.open(url, mode === "desktop" ? "_self" : "_blank", "noopener,noreferrer");
    }

    const res = await fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        student_id: student.id,
        category: "thanks",
        billing_month: month,
        message_text: messageText,
        status: "sent",
      }),
    });
    if (res.ok) {
      await refreshDashboard(month);
    }
  }

  async function handleLockApp() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setStudents([]);
    setLogs([]);
  }

  const navItems = [
    { id: "fees", label: "Fees", icon: Wallet },
    { id: "fee_msg", label: "Fee Msg", icon: MessageCircle },
    { id: "updates", label: "Updates", icon: Megaphone },
    { id: "logs", label: "History", icon: History },
  ];

  const composerKey = `${activeTab}-${month}-${settings?.updated_at || "init"}`;

  return (
    <main className="w-full max-w-[440px] min-h-dvh sm:min-h-[600px] sm:h-[min(90dvh,860px)] bg-gradient-to-br from-[#f8f6f0]/90 via-[#f3f0e8]/90 to-[#ece8de]/90 backdrop-blur-xl sm:rounded-[40px] sm:border-[5px] sm:border-white/85 shadow-[0_30px_75px_-16px_rgba(20,24,31,0.3),0_0_0_1px_rgba(20,24,31,0.08)] relative flex flex-col overflow-hidden">
      {/* Subtle Animated Pastel Orbs behind Frosted Glass Cards */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div className="animate-orb-slow absolute -top-16 -left-12 w-56 h-56 rounded-full bg-emerald-300/25 blur-3xl" />
        <div className="animate-orb-slower absolute top-1/3 -right-14 w-60 h-60 rounded-full bg-amber-300/25 blur-3xl" />
        <div className="animate-orb-slow absolute -bottom-12 left-10 w-56 h-56 rounded-full bg-indigo-300/20 blur-3xl" />
      </div>

      {!authenticated ? (
        <div className="relative z-10 flex-1 overflow-y-auto phone-scroll animate-tab-enter">
          <PinLockScreen
            onUnlocked={() => {
              setLoading(true);
              setAuthenticated(true);
            }}
          />
        </div>
      ) : (
        <>
          {/* Top Glass Header with PG Logo + Month Pill Dropdown */}
          <header className="relative z-30 px-4 pt-4 pb-3 flex items-center justify-between gap-2 bg-white/55 backdrop-blur-xl border-b border-white/75 shadow-[0_4px_20px_-8px_rgba(15,23,42,0.08)] sticky top-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="skeuo-card w-10 h-10 rounded-2xl flex items-center justify-center p-1.5 shrink-0">
                <Image src="/logo.svg" alt="PG Logo" width={28} height={28} className="rounded-lg" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-extrabold text-slate-900 truncate leading-tight">
                  {settings?.pg_name || "The Elite Stay PG"}
                </h1>
                <p className="text-[10px] font-semibold text-emerald-700 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                  WhatsApp Notifier
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <MonthDropdown
                value={month}
                onChange={(m) => {
                  setLoading(true);
                  setMonth(m);
                }}
              />
              <button
                type="button"
                onClick={() => refreshDashboard(month)}
                className="w-9 h-9 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-center text-slate-600 hover:text-slate-900"
                title="Refresh"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </header>

          {/* Scrollable Main Content */}
          <div className="relative z-10 flex-1 overflow-y-auto phone-scroll px-4 pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:pb-24">
            {error && (
              <div className="mb-3 px-3.5 py-2.5 rounded-2xl bg-rose-50/90 backdrop-blur-md border border-rose-200 text-xs font-medium text-rose-700 animate-tab-enter">
                {error}
              </div>
            )}

            {loading && students.length === 0 ? (
              <div className="space-y-3 py-6">
                <div className="skeuo-card h-24 rounded-[22px] animate-pulse" />
                <div className="skeuo-card h-36 rounded-[22px] animate-pulse" />
                <div className="skeuo-card h-36 rounded-[22px] animate-pulse" />
              </div>
            ) : (
              <div key={activeTab} className="animate-tab-enter">
                {activeTab === "fees" && (
                  <FeesTab
                    month={month}
                    students={students}
                    settings={settings}
                    onAddStudent={() => setStudentModal({ mode: "add" })}
                    onEditStudent={(student) => setStudentModal({ mode: "edit", student })}
                    onDeleteStudent={handleDeleteStudent}
                    onTogglePayment={handleTogglePayment}
                    onSaveSettings={handleSaveSettings}
                    onSendThanksOne={handleSendThanksOne}
                    onStartFeeQueue={(list, category) =>
                      setQueueModal({ students: list, category })
                    }
                    onOpenCustomModal={(student, category, preview) =>
                      setCustomModal({ student, category, preview })
                    }
                  />
                )}

                {activeTab === "fee_msg" && (
                  <MessageComposerTab
                    key={composerKey}
                    mode="fee"
                    month={month}
                    students={students}
                    settings={settings}
                    onSaveSettings={handleSaveSettings}
                    onOpenCustomModal={(student, category, preview) =>
                      setCustomModal({ student, category, preview })
                    }
                    onResetAllCustom={handleResetAllCustom}
                    onStartQueue={(list, category) =>
                      setQueueModal({ students: list, category })
                    }
                  />
                )}

                {activeTab === "updates" && (
                  <MessageComposerTab
                    key={composerKey}
                    mode="notice"
                    month={month}
                    students={students}
                    settings={settings}
                    onSaveSettings={handleSaveSettings}
                    onOpenCustomModal={(student, category, preview) =>
                      setCustomModal({ student, category, preview })
                    }
                    onResetAllCustom={handleResetAllCustom}
                    onStartQueue={(list, category) =>
                      setQueueModal({ students: list, category })
                    }
                  />
                )}

                {activeTab === "logs" && (
                  <LogsAndSettingsTab
                    key={settings?.updated_at || "settings"}
                    month={month}
                    logs={logs}
                    settings={settings}
                    onSaveSettings={handleSaveSettings}
                    onResetMonth={handleResetMonth}
                    onLockApp={handleLockApp}
                  />
                )}
              </div>
            )}
          </div>

          {/* Floating Dark Charcoal Bottom Dock (Fixed on mobile viewport, absolute inside desktop shell) */}
          <nav className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-3 right-3 mx-auto max-w-[412px] sm:absolute sm:bottom-3.5 sm:left-4 sm:right-4 sm:max-w-none z-40">
            <div className="skeuo-dock rounded-full p-1.5 grid grid-cols-4 gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`py-2 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all duration-200 ${
                      active
                        ? "bg-white text-slate-950 shadow-[0_4px_12px_rgba(255,255,255,0.28)] scale-[1.02]"
                        : "text-slate-300 hover:text-white active:scale-95"
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={active ? 2.4 : 2} />
                    <span className="text-[10px] font-bold leading-none">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Modals */}
          {studentModal && (
            <StudentModal
              initialStudent={studentModal.student || null}
              onClose={() => setStudentModal(null)}
              onSaved={() => refreshDashboard(month)}
            />
          )}

          {customModal && (
            <CustomMessageModal
              student={customModal.student}
              category={customModal.category}
              billingMonth={month}
              defaultMessagePreview={customModal.preview}
              onClose={() => setCustomModal(null)}
              onSaved={() => refreshDashboard(month)}
            />
          )}

          {queueModal && (
            <QueueModal
              queueStudents={queueModal.students}
              category={queueModal.category}
              billingMonth={month}
              settings={settings}
              onClose={() => {
                setQueueModal(null);
                refreshDashboard(month);
              }}
              onActionLogged={() => {}}
              onMarkPaid={handleTogglePayment}
            />
          )}
        </>
      )}
    </main>
  );
}
