"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, CheckCircle2, Delete, KeyRound, Lock, ShieldCheck, Smartphone } from "lucide-react";

/**
 * Mobile-app style 4-digit PIN lock screen with Forgot PIN (OTP to 8006234586 / Recovery Code).
 */
export default function PinLockScreen({ onUnlocked }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);

  // Forgot PIN state
  const [forgotMode, setForgotMode] = useState(false);
  const [resetMethod, setResetMethod] = useState("otp"); // "otp" | "recovery"
  const [phone, setPhone] = useState("8006234586");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPin, setNewPin] = useState("");
  const [resetMsg, setResetMsg] = useState("");
  const [resetErr, setResetErr] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  async function submitPin(value) {
    if (value.length !== 4 || submittingRef.current) return;
    submittingRef.current = true;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: value }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || "Incorrect PIN.");
        setPin("");
        return;
      }

      onUnlocked();
    } catch {
      setError("Network error. Please try again.");
      setPin("");
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  }

  function handleDigit(digit) {
    if (forgotMode || loading || pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError("");
    if (next.length === 4) {
      submitPin(next);
    }
  }

  function handleBackspace() {
    if (forgotMode || loading) return;
    setPin((prev) => prev.slice(0, -1));
  }

  useEffect(() => {
    function onKeyDown(e) {
      if (forgotMode) return;
      if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        handleBackspace();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  async function handleSendOtp(e) {
    e.preventDefault();
    setResetErr("");
    setResetMsg("");
    setResetBusy(true);
    try {
      const res = await fetch("/api/auth/forgot-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_otp", phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResetErr(data?.error || "Could not send OTP.");
        return;
      }
      setOtpSent(true);
      setResetMsg(data?.message || "OTP sent successfully!");
    } catch {
      setResetErr("Network error. Please try again.");
    } finally {
      setResetBusy(false);
    }
  }

  async function handleResetSubmit(e) {
    e.preventDefault();
    setResetErr("");
    setResetMsg("");
    setResetBusy(true);
    try {
      const payload =
        resetMethod === "otp"
          ? { action: "verify_otp", otp, new_pin: newPin }
          : { action: "recovery_code", recovery_code: recoveryCode, new_pin: newPin };

      const res = await fetch("/api/auth/forgot-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setResetErr(data?.error || "Failed to reset PIN.");
        return;
      }
      setResetMsg(data?.message || "New PIN has been set!");
      setOtp("");
      setRecoveryCode("");
      setNewPin("");
      setTimeout(() => {
        setForgotMode(false);
        setOtpSent(false);
        setResetMsg("");
        setPin("");
      }, 1400);
    } catch {
      setResetErr("Network error. Please try again.");
    } finally {
      setResetBusy(false);
    }
  }

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0", "Back"];

  if (forgotMode) {
    return (
      <div className="flex flex-col justify-center min-h-full px-6 py-8">
        <div className="skeuo-card animate-modal-pop rounded-[28px] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setResetErr("");
                setResetMsg("");
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
              PIN Reset
            </span>
          </div>

          <div>
            <h2 className="text-base font-extrabold text-slate-900">Forgot / Reset PIN</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Set a new 4-digit PIN using an OTP sent to <strong>+91 8006234586</strong> or your Recovery Code.
            </p>
          </div>

          <div className="skeuo-inset p-1 rounded-2xl grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                setResetMethod("otp");
                setResetErr("");
              }}
              className={`py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition ${
                resetMethod === "otp" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> OTP (8006234586)
            </button>
            <button
              type="button"
              onClick={() => {
                setResetMethod("recovery");
                setResetErr("");
              }}
              className={`py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition ${
                resetMethod === "recovery" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" /> Recovery Code
            </button>
          </div>

          {resetErr && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {resetErr}
            </div>
          )}
          {resetMsg && (
            <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{resetMsg}</span>
            </div>
          )}

          {resetMethod === "otp" ? (
            <>
              <form onSubmit={handleSendOtp} className="space-y-2.5">
                <label className="block text-[11px] font-semibold text-slate-600">
                  Registered Owner Mobile Number
                </label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="8006234586"
                    className="flex-1 skeuo-inset rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={resetBusy}
                    className="skeuo-green-btn px-4 py-2.5 rounded-xl text-xs font-bold shrink-0"
                  >
                    {resetBusy && !otpSent ? "Sending..." : otpSent ? "Resend" : "Send OTP"}
                  </button>
                </div>
              </form>

              {otpSent && (
                <form onSubmit={handleResetSubmit} className="space-y-3 pt-2 border-t border-slate-200/70">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      6-Digit OTP
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      placeholder="123456"
                      className="w-full skeuo-inset rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      New 4-Digit PIN
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                      placeholder="••••"
                      className="w-full skeuo-inset rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={resetBusy}
                    className="w-full skeuo-dark-btn py-3 rounded-full text-xs font-bold"
                  >
                    {resetBusy ? "Verifying..." : "Verify OTP & Set New PIN"}
                  </button>
                </form>
              )}
            </>
          ) : (
            <form onSubmit={handleResetSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Recovery Code (configured in Vercel / .env.local)
                </label>
                <input
                  type="password"
                  required
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value)}
                  placeholder="Enter RECOVERY_CODE"
                  className="w-full skeuo-inset rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  New 4-Digit PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                  placeholder="••••"
                  className="w-full skeuo-inset rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={resetBusy}
                className="w-full skeuo-dark-btn py-3 rounded-full text-xs font-bold"
              >
                {resetBusy ? "Updating..." : "Reset PIN Now"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-between min-h-full px-6 py-8 text-center">
      {/* Top Brand Header */}
      <div className="flex flex-col items-center mt-2">
        <div className="skeuo-card w-16 h-16 rounded-2xl flex items-center justify-center p-2 mb-4">
          <Image src="/logo.svg" alt="The Elite Stay PG" width={44} height={44} className="rounded-xl" />
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-3 py-1 rounded-full mb-2">
          <ShieldCheck className="w-3.5 h-3.5" />
          Protected PG Admin
        </span>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
          The Elite Stay PG
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Enter your 4-digit PIN to open WhatsApp Notifications
        </p>
      </div>

      {/* 4 PIN Dots */}
      <div className="my-5">
        <div className="skeuo-inset inline-flex items-center gap-4 px-6 py-4 rounded-2xl">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full transition-all duration-150 ${
                  filled
                    ? "bg-slate-900 scale-110 shadow-[0_2px_6px_rgba(15,23,42,0.4)]"
                    : "bg-slate-300/80"
                }`}
              />
            );
          })}
        </div>

        <div className="h-6 mt-3 flex items-center justify-center">
          {loading ? (
            <span className="text-xs font-semibold text-emerald-700 animate-pulse">
              Unlocking app...
            </span>
          ) : error ? (
            <span className="text-xs font-semibold text-rose-600">{error}</span>
          ) : (
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Lock className="w-3 h-3" /> Default PIN: 1234
            </span>
          )}
        </div>
      </div>

      {/* Tactile Keypad */}
      <div className="w-full max-w-[280px] space-y-3">
        <div className="grid grid-cols-3 gap-3">
          {keys.map((item) => {
            if (item === "Clear") {
              return (
                <button
                  key={item}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setPin("");
                    setError("");
                  }}
                  className="skeuo-card h-14 rounded-2xl text-xs font-semibold text-slate-500 active:scale-95 transition"
                >
                  Clear
                </button>
              );
            }

            if (item === "Back") {
              return (
                <button
                  key={item}
                  type="button"
                  disabled={loading}
                  onClick={handleBackspace}
                  className="skeuo-card h-14 rounded-2xl flex items-center justify-center text-slate-600 active:scale-95 transition"
                  aria-label="Backspace"
                >
                  <Delete className="w-5 h-5" />
                </button>
              );
            }

            return (
              <button
                key={item}
                type="button"
                disabled={loading}
                onClick={() => handleDigit(item)}
                className="skeuo-card h-14 rounded-2xl text-xl font-bold text-slate-800 hover:bg-white/90 hover:-translate-y-0.5 active:scale-95 transition-all duration-150"
              >
                {item}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setForgotMode(true)}
          className="text-xs font-bold text-emerald-700 hover:text-emerald-800 py-1.5 px-3 rounded-full hover:bg-white/60 transition"
        >
          Forgot PIN? (OTP / Reset)
        </button>
      </div>
    </div>
  );
}
