"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PacketSummary, PacketDetail, CaptureMetadata } from "@/types/packet";
import { DisplayFilterBar } from "./DisplayFilterBar";
import { PacketTable } from "./PacketTable";
import { PacketDetails } from "./PacketDetails";
import { PacketBytes } from "./PacketBytes";
import { TerminalPanel } from "@/components/ui/TerminalPanel";
import { Activity, Radio, Cpu, RefreshCw, FileText } from "lucide-react";

interface PacketAnalyzerProps {
  missionId: number;
  activeFilter?: string;
  onFilterChange?: (filter: string) => void;
}

export function PacketAnalyzer({ missionId, activeFilter, onFilterChange }: PacketAnalyzerProps) {
  const [metadata, setMetadata] = useState<CaptureMetadata | null>(null);
  const [packets, setPackets] = useState<PacketSummary[]>([]);
  const [selectedPacketNumber, setSelectedPacketNumber] = useState<number | null>(null);
  const [selectedPacketDetail, setSelectedPacketDetail] = useState<PacketDetail | null>(null);
  const [currentFilter, setCurrentFilter] = useState(activeFilter || "");
  const [filterError, setFilterError] = useState<string | null>(null);
  const [loadingPackets, setLoadingPackets] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [showBeginnerHelp, setShowBeginnerHelp] = useState(false);

  // Sync when activeFilter prop changes from parent
  useEffect(() => {
    if (activeFilter !== undefined && activeFilter !== currentFilter) {
      setCurrentFilter(activeFilter);
      fetchPackets(activeFilter);
    }
  }, [activeFilter]);

  // Fetch capture metadata
  useEffect(() => {
    async function loadMetadata() {
      try {
        const res = await fetch(`/api/missions/${missionId}/capture`);
        if (res.ok) {
          const data = await res.json();
          setMetadata(data);
        }
      } catch (err) {
        console.error("Failed to load metadata:", err);
      }
    }
    loadMetadata();
  }, [missionId]);

  // Load packets (with or without filter)
  const fetchPackets = useCallback(
    async (filterStr: string = "") => {
      setLoadingPackets(true);
      setFilterError(null);

      try {
        const url = filterStr
          ? `/api/missions/${missionId}/packets?filter=${encodeURIComponent(filterStr)}`
          : `/api/missions/${missionId}/packets`;

        const res = await fetch(url);
        const data = await res.json();

        if (!res.ok) {
          if (data.error === "FILTER_NOT_SUPPORTED") {
            setFilterError(data.message || "Filter not supported.");
          } else {
            setFilterError("Failed to apply filter.");
          }
          setLoadingPackets(false);
          return;
        }

        setPackets(data.packets || []);

        // Auto-select the first packet if available
        if (data.packets && data.packets.length > 0) {
          setSelectedPacketNumber(data.packets[0].number);
        } else {
          setSelectedPacketNumber(null);
          setSelectedPacketDetail(null);
        }
      } catch (err) {
        console.error("Error fetching packets:", err);
        setFilterError("Network error while communicating with packet analyzer.");
      } finally {
        setLoadingPackets(false);
      }
    },
    [missionId]
  );

  // Initial load
  useEffect(() => {
    fetchPackets("");
  }, [fetchPackets]);

  // Load detail whenever selected packet changes
  useEffect(() => {
    if (!selectedPacketNumber) {
      setSelectedPacketDetail(null);
      return;
    }

    async function loadDetail() {
      setLoadingDetail(true);
      try {
        const res = await fetch(`/api/missions/${missionId}/packets/${selectedPacketNumber}`);
        if (res.ok) {
          const data = await res.json();
          setSelectedPacketDetail(data.packet);
        }
      } catch (err) {
        console.error("Error loading packet detail:", err);
      } finally {
        setLoadingDetail(false);
      }
    }

    loadDetail();
  }, [missionId, selectedPacketNumber]);

  const handleApplyFilter = (filter: string) => {
    setCurrentFilter(filter);
    onFilterChange?.(filter);
    fetchPackets(filter);
  };

  const handleClearFilter = () => {
    setCurrentFilter("");
    setFilterError(null);
    onFilterChange?.("");
    fetchPackets("");
  };

  return (
    <div className="w-full space-y-3 font-mono">
      {/* Top Capture Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded bg-slate-900/80 border border-cyan-500/30 text-xs">
        <div className="flex items-center gap-2">
          <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span className="font-bold text-white uppercase tracking-wider">
            WIRESHARK PACKET ANALYZER
          </span>
          {metadata && (
            <span className="text-[11px] text-slate-500 hidden sm:inline">
              // {metadata.filename} ({metadata.packet_count} frames)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <button
            type="button"
            onClick={() => setShowBeginnerHelp(!showBeginnerHelp)}
            className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 hover:text-white transition-colors flex items-center gap-1 font-sans text-xs"
          >
            <span>💡 Wireshark 101</span>
          </button>

          <span>
            SHOWING: <strong className="text-cyan-400">{packets.length}</strong>
            {metadata ? ` / ${metadata.packet_count}` : ""}
          </span>
          <button
            type="button"
            onClick={() => fetchPackets(currentFilter)}
            className="p-1 rounded text-slate-400 hover:text-cyan-300 transition-colors"
            title="Reload packet stream"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Beginner Wireshark 101 Teaching Card */}
      {showBeginnerHelp && (
        <div className="p-3.5 rounded-lg bg-slate-900/90 border border-cyan-500/40 font-sans text-xs text-slate-200 space-y-2 animate-in fade-in">
          <div className="font-bold text-cyan-300 flex items-center justify-between font-mono text-[11px] uppercase">
            <span>🎓 Quick Wireshark Guide for Beginners</span>
            <button onClick={() => setShowBeginnerHelp(false)} className="text-slate-400 hover:text-white">✕</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300 leading-relaxed">
            <div className="p-2 rounded bg-slate-950/60 border border-slate-800">
              <strong className="text-emerald-400 block mb-0.5">1. Filter Toolbar:</strong>
              Type filters like <code className="text-cyan-300">icmp</code>, <code className="text-cyan-300">dns</code>, or <code className="text-cyan-300">tcp.port == 443</code> to hide noise and isolate target packets.
            </div>
            <div className="p-2 rounded bg-slate-950/60 border border-slate-800">
              <strong className="text-cyan-400 block mb-0.5">2. Packet List (Top):</strong>
              Each row is one network transmission. Check <strong>Source</strong> (who sent it) and <strong>Destination</strong> (who received it).
            </div>
            <div className="p-2 rounded bg-slate-950/60 border border-slate-800">
              <strong className="text-purple-400 block mb-0.5">3. Packet Details (Middle):</strong>
              Click any row! Expand the arrows to inspect IP headers, TCP flags, DNS questions, or ICMP types.
            </div>
            <div className="p-2 rounded bg-slate-950/60 border border-slate-800">
              <strong className="text-amber-400 block mb-0.5">4. Packet Bytes (Bottom):</strong>
              Shows the raw payload bytes in Hex and ASCII characters. Secret flags and cleartext passwords appear here!
            </div>
          </div>
        </div>
      )}

      {/* 1. Display Filter Bar */}
      <DisplayFilterBar
        currentFilter={currentFilter}
        onApplyFilter={handleApplyFilter}
        onClearFilter={handleClearFilter}
        isLoading={loadingPackets}
        filterError={filterError}
      />

      {/* 2. Packet Table */}
      <PacketTable
        packets={packets}
        selectedPacketNumber={selectedPacketNumber}
        onSelectPacket={setSelectedPacketNumber}
        isLoading={loadingPackets}
      />

      {/* 3. Packet Details Panel */}
      <PacketDetails packet={selectedPacketDetail} isLoading={loadingDetail} />

      {/* 4. Raw Packet Bytes Panel */}
      <PacketBytes packet={selectedPacketDetail} />
    </div>
  );
}
