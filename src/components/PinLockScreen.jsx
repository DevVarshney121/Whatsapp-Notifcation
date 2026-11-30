"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Delete, Lock, ShieldCheck } from "lucide-react";

/**
 * Mobile-app style 4-digit PIN lock screen.
 * Works via on-screen keypad OR laptop keyboard numbers.
 */
export default function PinLockScreen({ onUnlocked }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);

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
        setError(data?.error || "Galat PIN hai.");
        setPin("");
        return;
      }

      onUnlocked();
    } catch {
      setError("Network error. Kripya dubara try karein.");
      setPin("");
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  }

  function handleDigit(digit) {
    if (loading || pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError("");
    if (next.length === 4) {
      submitPin(next);
    }
  }

  function handleBackspace() {
    if (loading) return;
    setPin((prev) => prev.slice(0, -1));
  }

  useEffect(() => {
    function onKeyDown(e) {
      if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        handleBackspace();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0", "Back"];

  return (
    <div className="flex flex-col items-center justify-between min-h-[760px] px-6 py-10 text-center">
      {/* Top Brand Header */}
      <div className="flex flex-col items-center mt-4">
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
          WhatsApp Notification App kholne ke liye 4-digit PIN daalein
        </p>
      </div>

      {/* 4 PIN Dots */}
      <div className="my-6">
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
              <Lock className="w-3 h-3" /> Default PIN: 1234 (editable in .env.local)
            </span>
          )}
        </div>
      </div>

      {/* Tactile Keypad */}
      <div className="w-full max-w-[280px] grid grid-cols-3 gap-3 mb-2">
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
    </div>
  );
}
