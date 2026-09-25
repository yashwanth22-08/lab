"use client";

import React, { useState } from "react";
import { PacketDetail } from "@/types/packet";
import { Binary, Copy, Check } from "lucide-react";

interface PacketBytesProps {
  packet: PacketDetail | null;
}

export function PacketBytes({ packet }: PacketBytesProps) {
  const [copied, setCopied] = useState(false);

  if (!packet) {
    return (
      <div className="p-6 rounded border border-slate-800/80 bg-slate-950/60 font-mono text-center text-xs text-slate-600">
        <p className="uppercase tracking-wider">RAW PACKET BYTES</p>
        <p className="text-[11px] mt-0.5 text-slate-700">Select a packet to view its hexadecimal byte stream.</p>
      </div>
    );
  }

  const handleCopyBytes = () => {
    navigator.clipboard.writeText(packet.rawHex);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full rounded border border-cyan-500/30 bg-slate-950/90 font-mono text-xs overflow-hidden shadow-2xl">
      {/* Title Bar */}
      <div className="px-3.5 py-2 bg-slate-900/90 border-b border-cyan-500/30 flex items-center justify-between text-slate-400 text-[10px] uppercase tracking-wider font-semibold">
        <div className="flex items-center gap-1.5">
          <Binary className="w-3.5 h-3.5 text-cyan-400" />
          <span>PACKET BYTES ({packet.rawBytes.length} BYTES)</span>
        </div>

        <button
          type="button"
          onClick={handleCopyBytes}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
          title="Copy raw hex bytes"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span>COPIED</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3 text-cyan-400" />
              <span>COPY HEX</span>
            </>
          )}
        </button>
      </div>

      {/* Hex Dump Container */}
      <div className="p-3 max-h-[180px] overflow-y-auto scrollbar-thin bg-black/60 font-mono text-[11px] leading-relaxed select-text">
        <table className="w-full border-collapse">
          <tbody>
            {packet.hexDumpLines.map((line, idx) => {
              // Group 16 bytes into two groups of 8
              const first8 = line.hex.slice(0, 8).join(" ");
              const last8 = line.hex.slice(8, 16).join(" ");

              return (
                <tr key={idx} className="hover:bg-slate-900/60 transition-colors">
                  {/* Offset column */}
                  <td className="pr-4 text-cyan-500/80 font-bold select-none whitespace-nowrap w-12">
                    {line.offset}
                  </td>

                  {/* Hex bytes column */}
                  <td className="pr-4 whitespace-nowrap tracking-wider text-slate-200">
                    <span className="text-cyan-300">{first8}</span>
                    <span className="mx-2 text-slate-700"> </span>
                    <span className="text-cyan-300">{last8}</span>
                  </td>

                  {/* ASCII column */}
                  <td className="pl-3 text-slate-400 border-l border-slate-800/80 tracking-widest whitespace-nowrap">
                    {line.ascii}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
