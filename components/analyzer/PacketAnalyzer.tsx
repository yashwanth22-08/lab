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
}

export function PacketAnalyzer({ missionId }: PacketAnalyzerProps) {
  const [metadata, setMetadata] = useState<CaptureMetadata | null>(null);
  const [packets, setPackets] = useState<PacketSummary[]>([]);
  const [selectedPacketNumber, setSelectedPacketNumber] = useState<number | null>(null);
  const [selectedPacketDetail, setSelectedPacketDetail] = useState<PacketDetail | null>(null);
  const [currentFilter, setCurrentFilter] = useState("");
  const [filterError, setFilterError] = useState<string | null>(null);
  const [loadingPackets, setLoadingPackets] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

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
    fetchPackets(filter);
  };

  const handleClearFilter = () => {
    setCurrentFilter("");
    setFilterError(null);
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

        <div className="flex items-center gap-3 text-[11px] text-slate-400">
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
