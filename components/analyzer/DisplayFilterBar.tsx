"use client";

import React, { useState } from "react";
import { Search, X, Check, AlertCircle, HelpCircle, Filter } from "lucide-react";

interface DisplayFilterBarProps {
  currentFilter: string;
  onApplyFilter: (filter: string) => void;
  onClearFilter: () => void;
  isLoading?: boolean;
  filterError?: string | null;
}

const SUPPORTED_FILTERS = [
  "icmp",
  "dns",
  "tcp",
  "udp",
  "http",
  "ip.addr == 192.168.10.20",
  "ip.src == 192.168.10.20",
  "ip.dst == 8.8.8.8",
  "tcp.flags.syn == 1",
  "tcp.flags.ack == 1",
  "tcp.port == 443",
  "udp.port == 53",
];

export function DisplayFilterBar({
  currentFilter,
  onApplyFilter,
  onClearFilter,
  isLoading = false,
  filterError = null,
}: DisplayFilterBarProps) {
  const [inputVal, setInputVal] = useState(currentFilter);
  const [showHelp, setShowHelp] = useState(false);

  // Sync internal state when external filter changes
  React.useEffect(() => {
    setInputVal(currentFilter);
  }, [currentFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApplyFilter(inputVal.trim());
  };

  const handleClear = () => {
    setInputVal("");
    onClearFilter();
  };

  return (
    <div className="w-full font-mono space-y-2">
      <form onSubmit={handleSubmit} className="relative flex items-center gap-2">
        <div className="relative flex-1 flex items-center">
          <div className="absolute left-3.5 text-cyan-400 pointer-events-none flex items-center">
            <Filter className="w-4 h-4" />
          </div>

          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="Type filter here... e.g. dns, icmp, ip.src == 192.168.1.10"
            className={`
              w-full bg-slate-950/90 text-slate-100 text-sm sm:text-base font-mono tracking-wide
              pl-10 pr-20 py-2.5 sm:py-3 rounded-xl border transition-all outline-none
              ${
                filterError
                  ? "border-rose-500 shadow-red-glow/20 focus:border-rose-400"
                  : inputVal.trim()
                  ? "border-emerald-500/60 shadow-green-glow/10 focus:border-emerald-400"
                  : "border-cyan-500/30 focus:border-cyan-400 focus:shadow-cyan-glow/20"
              }
              placeholder:text-slate-500 placeholder:font-sans
            `}
          />

          <div className="absolute right-2.5 flex items-center gap-1.5">
            {inputVal && (
              <button
                type="button"
                onClick={handleClear}
                className="p-1 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                title="Clear filter"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="px-2.5 py-1.5 rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-bold text-xs flex items-center gap-1 transition-colors shadow-md shadow-cyan-500/20"
              title="Apply filter"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Apply</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowHelp(!showHelp)}
          className={`px-3 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors flex items-center gap-1.5 shrink-0 ${
            showHelp
              ? "bg-purple-950/60 border-purple-500/60 text-purple-300"
              : "bg-slate-900/60 border-slate-800 text-slate-300 hover:text-cyan-300 hover:border-slate-700"
          }`}
          title="Supported filters guide"
        >
          <HelpCircle className="w-4 h-4" />
          <span>HELP</span>
        </button>
      </form>

      {/* Filter Error Warning */}
      {filterError && (
        <div className="p-3 rounded bg-rose-950/70 border border-rose-500/60 text-xs text-rose-300 font-mono shadow-red-glow/20 space-y-1">
          <div className="flex items-center gap-2 font-bold uppercase text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>FILTER NOT SUPPORTED</span>
          </div>
          <p className="text-[11px] text-slate-300 font-sans">
            This training analyzer currently supports:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 text-[11px] font-mono text-cyan-300 pt-1">
            <code>icmp</code>
            <code>dns</code>
            <code>tcp</code>
            <code>udp</code>
            <code>ip.addr</code>
            <code>ip.src</code>
            <code>ip.dst</code>
            <code>tcp.flags.syn</code>
            <code>tcp.flags.ack</code>
            <code>tcp.port</code>
            <code>udp.port</code>
          </div>
        </div>
      )}

      {/* Filter Syntax Quick Guide Dropdown */}
      {showHelp && (
        <div className="p-3.5 rounded bg-slate-900/90 border border-purple-500/40 text-xs space-y-2">
          <div className="flex items-center justify-between text-purple-400 font-bold uppercase text-[11px]">
            <span>WIRESHARK TRAINING DISPLAY FILTERS</span>
            <button onClick={() => setShowHelp(false)} className="text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SUPPORTED_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setInputVal(f);
                  onApplyFilter(f);
                }}
                className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[11px] text-cyan-300 hover:border-cyan-400 hover:text-white transition-colors"
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
