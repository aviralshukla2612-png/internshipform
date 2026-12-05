"use client";

import React, { useState, useRef, useEffect } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";

interface PremiumDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (date: string) => void;
  placeholder?: string;
  minYear?: number;
  maxYear?: number;
  className?: string;
  required?: boolean;
  theme?: "light" | "dark";
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const SHORT_DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function PremiumDatePicker({
  value,
  onChange,
  placeholder = "Select Date",
  minYear = 1970,
  maxYear = new Date().getFullYear(),
  className = "",
  required = false,
  theme = "light",
}: PremiumDatePickerProps) {
  const isDark = theme === "dark";
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse initial selected date or default to 2002 for DOB
  const parsedDate = value ? new Date(value) : null;
  const initialYear = parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate.getFullYear() : 2002;
  const initialMonth = parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate.getMonth() : 0;

  const [viewYear, setViewYear] = useState<number>(initialYear);
  const [viewMonth, setViewMonth] = useState<number>(initialMonth);

  // Synchronize when value changes from outside
  useEffect(() => {
    if (value) {
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      }
    }
  }, [value]);

  // Handle outside click to close popover
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Month navigation
  const prevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => Math.max(minYear, y - 1));
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => Math.min(maxYear, y + 1));
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Calendar calculations
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const handleSelectDay = (day: number) => {
    const formattedMonth = String(viewMonth + 1).padStart(2, "0");
    const formattedDay = String(day).padStart(2, "0");
    const isoString = `${viewYear}-${formattedMonth}-${formattedDay}`;
    onChange(isoString);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
  };

  // Display label formatting
  const displayValue = parsedDate && !isNaN(parsedDate.getTime())
    ? `${parsedDate.getDate()} ${MONTH_NAMES[parsedDate.getMonth()]} ${parsedDate.getFullYear()}`
    : "";

  // Available year choices
  const years = [];
  for (let y = maxYear; y >= minYear; y--) {
    years.push(y);
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Trigger Button */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 border rounded-xl text-sm cursor-pointer transition shadow-sm ${
          isDark
            ? isOpen
              ? "bg-zinc-900 border-blue-500 ring-2 ring-blue-500/20"
              : "bg-zinc-900 border-zinc-800 hover:border-zinc-700"
            : isOpen
              ? "bg-white border-blue-500 ring-2 ring-blue-500/20"
              : "bg-white border-slate-300 hover:border-slate-400"
        }`}
      >
        <div className="flex items-center gap-2.5 truncate">
          <CalendarIcon className={`w-4 h-4 shrink-0 ${isDark ? "text-blue-400" : "text-blue-600"}`} />
          {displayValue ? (
            <span className={`font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>{displayValue}</span>
          ) : (
            <span className={`font-normal ${isDark ? "text-zinc-500" : "text-slate-400"}`}>{placeholder}</span>
          )}
        </div>

        {displayValue && (
          <button
            type="button"
            onClick={handleClear}
            className={`p-1 rounded-md transition ${
              isDark
                ? "text-zinc-400 hover:text-red-400 hover:bg-zinc-800"
                : "text-slate-400 hover:text-red-500 hover:bg-slate-100"
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Hidden input for form validation */}
      {required && (
        <input
          type="text"
          value={value}
          required={required}
          readOnly
          className="sr-only"
          tabIndex={-1}
        />
      )}

      {/* Premium Popover Calendar */}
      {isOpen && (
        <div
          className={`absolute top-full left-0 mt-1.5 z-50 w-full max-w-[300px] min-w-[260px] border rounded-2xl shadow-2xl p-2.5 animate-in fade-in zoom-in-95 duration-150 ${
            isDark
              ? "bg-zinc-950 border-zinc-800 text-zinc-100 shadow-black/80"
              : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          {/* Header Controls */}
          <div
            className={`flex items-center justify-between gap-1 pb-2 mb-1.5 border-b ${
              isDark ? "border-zinc-800" : "border-slate-100"
            }`}
          >
            <button
              type="button"
              onClick={prevMonth}
              className={`p-1.5 rounded-lg transition ${
                isDark
                  ? "text-zinc-400 hover:text-white hover:bg-zinc-800"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5">
              {/* Month Dropdown */}
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className={`px-2 py-1 border rounded-lg text-xs font-bold focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer ${
                  isDark
                    ? "bg-zinc-900 border-zinc-700 text-white"
                    : "bg-slate-50 border-slate-200 text-slate-800"
                }`}
              >
                {MONTH_NAMES.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m}
                  </option>
                ))}
              </select>

              {/* Year Dropdown */}
              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className={`px-2 py-1 border rounded-lg text-xs font-bold focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer ${
                  isDark
                    ? "bg-zinc-900 border-zinc-700 text-white"
                    : "bg-slate-50 border-slate-200 text-slate-800"
                }`}
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={nextMonth}
              className={`p-1.5 rounded-lg transition ${
                isDark
                  ? "text-zinc-400 hover:text-white hover:bg-zinc-800"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {SHORT_DAYS.map((day) => (
              <span
                key={day}
                className={`text-[11px] font-bold py-0.5 ${
                  isDark ? "text-zinc-500" : "text-slate-400"
                }`}
              >
                {day}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {/* Previous month padding days */}
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <span
                key={`prev-${i}`}
                className={`text-[11px] py-1 select-none ${
                  isDark ? "text-zinc-700" : "text-slate-300"
                }`}
              >
                {daysInPrevMonth - firstDayOfWeek + i + 1}
              </span>
            ))}

            {/* Current month days */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const formattedMonth = String(viewMonth + 1).padStart(2, "0");
              const formattedDay = String(day).padStart(2, "0");
              const dateString = `${viewYear}-${formattedMonth}-${formattedDay}`;
              const isSelected = value === dateString;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`text-[11px] font-semibold py-1 rounded-lg transition duration-150 ${
                    isSelected
                      ? "bg-blue-600 text-white shadow-md shadow-blue-500/30 font-bold"
                      : isDark
                        ? "text-zinc-200 hover:bg-zinc-800 hover:text-white"
                        : "text-slate-700 hover:bg-blue-50 hover:text-blue-600"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Quick Footer Controls */}
          <div
            className={`flex items-center justify-between pt-2 mt-2 border-t text-xs ${
              isDark ? "border-zinc-800" : "border-slate-100"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                const today = new Date();
                setViewYear(today.getFullYear());
                setViewMonth(today.getMonth());
              }}
              className="text-blue-400 font-semibold hover:underline"
            >
              Current Month
            </button>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className={`px-3 py-1 font-semibold rounded-lg transition ${
                isDark
                  ? "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700"
              }`}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
