"use client";

import React, { useEffect, useRef } from "react";
import { PacketSummary } from "@/types/packet";

interface PacketTableProps {
  packets: PacketSummary[];
  selectedPacketNumber: number | null;
  onSelectPacket: (packetNumber: number) => void;
  isLoading?: boolean;
}

export function PacketTable({
  packets,
  selectedPacketNumber,
  onSelectPacket,
  isLoading = false,
}: PacketTableProps) {
  const tableRef = useRef<HTMLDivElement>(null);

  // Keyboard navigation (ArrowUp, ArrowDown)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!tableRef.current?.contains(document.activeElement) && document.activeElement?.tagName === "INPUT") {
        return; // Don't steal arrow keys when typing in filter or answer inputs
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (selectedPacketNumber === null) {
          if (packets.length > 0) onSelectPacket(packets[0].number);
        } else {
          const idx = packets.findIndex((p) => p.number === selectedPacketNumber);
          if (idx < packets.length - 1) {
            onSelectPacket(packets[idx + 1].number);
          }
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (selectedPacketNumber !== null) {
          const idx = packets.findIndex((p) => p.number === selectedPacketNumber);
          if (idx > 0) {
            onSelectPacket(packets[idx - 1].number);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [packets, selectedPacketNumber, onSelectPacket]);

  const getProtocolBadge = (proto: string) => {
    switch (proto.toUpperCase()) {
      case "ICMP":
        return "text-teal-400 bg-teal-950/60 border-teal-500/40";
      case "DNS":
        return "text-sky-400 bg-sky-950/60 border-sky-500/40";
      case "TCP":
        return "text-purple-400 bg-purple-950/60 border-purple-500/40";
      case "UDP":
        return "text-amber-400 bg-amber-950/60 border-amber-500/40";
      case "HTTP":
        return "text-emerald-400 bg-emerald-950/60 border-emerald-500/40";
      default:
        return "text-slate-400 bg-slate-900 border-slate-700";
    }
  };

  return (
    <div
      ref={tableRef}
      tabIndex={0}
      className="relative w-full rounded-xl border border-cyan-500/30 bg-slate-950/95 overflow-hidden font-mono outline-none focus:border-cyan-400 shadow-2xl"
    >
      <div className="overflow-x-auto max-h-[380px] scrollbar-thin">
        <table className="w-full text-left text-sm border-collapse">
          {/* Table Header */}
          <thead className="sticky top-0 z-10 bg-slate-900/95 border-b border-cyan-500/30 text-slate-300 font-bold text-xs uppercase tracking-wider backdrop-blur-sm select-none">
            <tr>
              <th className="py-2.5 px-3 w-14 text-center">No.</th>
              <th className="py-2.5 px-3 w-24">Time</th>
              <th className="py-2.5 px-3.5 w-40">Source IP</th>
              <th className="py-2.5 px-3.5 w-40">Destination IP</th>
              <th className="py-2.5 px-3 w-24 text-center">Protocol</th>
              <th className="py-2.5 px-2.5 w-18 text-right">Length</th>
              <th className="py-2.5 px-3.5">Packet Summary / Info</th>
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-slate-900/80 text-xs sm:text-sm">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="py-14 text-center text-cyan-400 font-sans">
                  <div className="inline-block w-7 h-7 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin mb-2" />
                  <p className="text-sm font-medium">Loading packet stream from capture...</p>
                </td>
              </tr>
            ) : packets.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400 font-sans text-sm">
                  🔍 No packets found for this filter. Click <span className="text-cyan-300 font-semibold font-mono">X</span> to clear the filter.
                </td>
              </tr>
            ) : (
              packets.map((pkt) => {
                const isSelected = selectedPacketNumber === pkt.number;

                return (
                  <tr
                    key={pkt.number}
                    onClick={() => onSelectPacket(pkt.number)}
                    className={`
                      cursor-pointer transition-colors duration-150 select-none
                      ${
                        isSelected
                          ? "bg-cyan-500/20 text-white font-medium border-l-4 border-l-cyan-400 shadow-inner"
                          : "hover:bg-slate-900/80 text-slate-300"
                      }
                    `}
                  >
                    <td className="py-2 px-3 text-center text-slate-400 font-mono text-xs">{pkt.number}</td>
                    <td className="py-2 px-3 text-slate-400 whitespace-nowrap text-xs font-mono">{pkt.time}</td>
                    <td className="py-2 px-3.5 whitespace-nowrap truncate max-w-[150px] font-mono text-xs sm:text-sm" title={pkt.source}>
                      {pkt.source}
                    </td>
                    <td className="py-2 px-3.5 whitespace-nowrap truncate max-w-[150px] font-mono text-xs sm:text-sm" title={pkt.destination}>
                      {pkt.destination}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border uppercase tracking-wider ${getProtocolBadge(
                          pkt.protocol
                        )}`}
                      >
                        {pkt.protocol}
                      </span>
                    </td>
                    <td className="py-2 px-2.5 text-right text-slate-400 font-mono text-xs">{pkt.length}</td>
                    <td className="py-2 px-3.5 truncate max-w-[320px] text-slate-200 text-xs sm:text-sm" title={pkt.info}>
                      {pkt.info}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
