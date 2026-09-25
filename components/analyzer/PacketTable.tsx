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
      className="relative w-full rounded border border-cyan-500/30 bg-slate-950/90 overflow-hidden font-mono outline-none focus:border-cyan-400 shadow-2xl"
    >
      <div className="overflow-x-auto max-h-[320px] scrollbar-thin">
        <table className="w-full text-left text-xs border-collapse">
          {/* Table Header */}
          <thead className="sticky top-0 z-10 bg-slate-900/95 border-b border-cyan-500/30 text-slate-400 uppercase text-[10px] tracking-wider backdrop-blur-sm select-none">
            <tr>
              <th className="py-2 px-2.5 w-12 text-center">No.</th>
              <th className="py-2 px-2.5 w-20">Time</th>
              <th className="py-2 px-3 w-36">Source</th>
              <th className="py-2 px-3 w-36">Destination</th>
              <th className="py-2 px-2.5 w-20">Protocol</th>
              <th className="py-2 px-2 w-16 text-right">Length</th>
              <th className="py-2 px-3">Info</th>
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-slate-900 text-[11px]">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-cyan-400">
                  <div className="inline-block w-6 h-6 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin mb-2" />
                  <p>PARSING PACKET STREAM FROM PCAP...</p>
                </td>
              </tr>
            ) : packets.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-500 font-sans">
                  No packets match the current display filter.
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
                      cursor-pointer transition-colors duration-100 select-none
                      ${
                        isSelected
                          ? "bg-cyan-500/25 text-white font-semibold border-l-4 border-l-cyan-400"
                          : "hover:bg-slate-900/70 text-slate-300"
                      }
                    `}
                  >
                    <td className="py-1.5 px-2.5 text-center text-slate-400">{pkt.number}</td>
                    <td className="py-1.5 px-2.5 text-slate-400 whitespace-nowrap">{pkt.time}</td>
                    <td className="py-1.5 px-3 whitespace-nowrap truncate max-w-[140px]" title={pkt.source}>
                      {pkt.source}
                    </td>
                    <td className="py-1.5 px-3 whitespace-nowrap truncate max-w-[140px]" title={pkt.destination}>
                      {pkt.destination}
                    </td>
                    <td className="py-1.5 px-2.5 whitespace-nowrap">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${getProtocolBadge(
                          pkt.protocol
                        )}`}
                      >
                        {pkt.protocol}
                      </span>
                    </td>
                    <td className="py-1.5 px-2 text-right text-slate-400">{pkt.length}</td>
                    <td className="py-1.5 px-3 truncate max-w-[280px] text-slate-200" title={pkt.info}>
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
