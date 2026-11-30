"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar, Check, ChevronDown } from "lucide-react";
import { formatMonthLabel, getMonthOptions } from "@/lib/months";

/**
 * Pill-shaped Month & Year dropdown inspired by the user's screenshot:
 * [ Green Calendar Icon | November 2026 | Down Arrow ]
 */
export default function MonthDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const options = getMonthOptions();
  const activeLabel = formatMonthLabel(value);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 bg-white/85 backdrop-blur-md border border-white/95 px-3.5 py-2 rounded-2xl shadow-[0_4px_14px_-4px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,1)] hover:bg-white active:scale-[0.97] transition-all duration-150"
      >
        <Calendar className="w-4 h-4 text-emerald-700 shrink-0" strokeWidth={2.2} />
        <span className="text-[13px] font-semibold text-slate-900 whitespace-nowrap">
          {activeLabel}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="animate-modal-pop absolute right-0 mt-2 w-52 max-h-72 overflow-y-auto phone-scroll z-50 bg-white/88 backdrop-blur-xl border border-white/90 rounded-2xl shadow-[0_18px_38px_-10px_rgba(15,23,42,0.24)] p-1.5">
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-[13px] font-medium transition ${
                  selected
                    ? "bg-emerald-50 text-emerald-800 font-semibold"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span>{opt.label}</span>
                {selected && <Check className="w-4 h-4 text-emerald-700" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
