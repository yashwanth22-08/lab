"use client";

import React, { useState } from "react";
import { PacketDetail, PacketLayer } from "@/types/packet";
import { ChevronDown, ChevronRight, Layers } from "lucide-react";

interface PacketDetailsProps {
  packet: PacketDetail | null;
  isLoading?: boolean;
}

export function PacketDetails({ packet, isLoading = false }: PacketDetailsProps) {
  // Keep track of collapsed layer indices
  const [collapsedLayers, setCollapsedLayers] = useState<{ [key: string]: boolean }>({});

  const toggleLayer = (layerName: string) => {
    setCollapsedLayers((prev) => ({
      ...prev,
      [layerName]: !prev[layerName],
    }));
  };

  if (isLoading) {
    return (
      <div className="p-6 rounded border border-slate-800 bg-slate-950/80 font-mono text-center text-xs text-cyan-400">
        <div className="inline-block w-5 h-5 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin mb-2" />
        <p>DISSECTING PROTOCOL LAYERS...</p>
      </div>
    );
  }

  if (!packet) {
    return (
      <div className="p-8 rounded-xl border border-slate-800/80 bg-slate-950/60 font-sans text-center text-slate-400">
        <Layers className="w-10 h-10 mx-auto mb-2 text-cyan-400/60 animate-pulse" />
        <p className="font-bold text-white text-sm uppercase tracking-wider">👆 Click a Packet Row to Inspect</p>
        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
          Selecting any packet from the table above reveals its IP addresses, ports, protocols, and handshake details here.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full rounded-xl border border-cyan-500/30 bg-slate-950/95 font-mono overflow-hidden shadow-2xl">
      <div className="px-4 py-2.5 bg-slate-900/90 border-b border-cyan-500/30 flex items-center justify-between text-slate-300 text-xs sm:text-sm font-bold uppercase tracking-wider">
        <span className="flex items-center gap-2">
          <span>📦 PACKET DETAILS</span>
          <span className="text-cyan-400 font-mono">// Frame #{packet.number}</span>
        </span>
        <span className="px-2.5 py-0.5 rounded-full text-xs bg-cyan-950 text-cyan-300 border border-cyan-500/40">
          {packet.protocol}
        </span>
      </div>

      <div className="p-3 space-y-2 max-h-[300px] overflow-y-auto scrollbar-thin">
        {packet.layers.map((layer) => {
          const isCollapsed = !!collapsedLayers[layer.name];

          return (
            <div
              key={layer.name}
              className="rounded-lg bg-slate-900/60 border border-slate-800 overflow-hidden"
            >
              {/* Layer Title Bar */}
              <button
                type="button"
                onClick={() => toggleLayer(layer.name)}
                className="w-full px-3 py-2 flex items-center gap-2 text-left hover:bg-slate-800/60 transition-colors text-slate-200 select-none group"
              >
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4 text-cyan-400 shrink-0 group-hover:scale-110 transition-transform" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-cyan-400 shrink-0 group-hover:scale-110 transition-transform" />
                )}
                <span className="font-semibold text-xs sm:text-sm tracking-wide group-hover:text-cyan-300 transition-colors font-sans">
                  {layer.title}
                </span>
              </button>

              {/* Layer Fields */}
              {!isCollapsed && (
                <div className="px-8 py-2.5 border-t border-slate-800/80 bg-slate-950/70 space-y-1.5 font-mono">
                  {layer.fields.map((field, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col sm:flex-row sm:items-baseline justify-between text-xs sm:text-sm gap-1 hover:bg-slate-900/50 px-2 py-1 rounded transition-colors"
                    >
                      <span className="text-slate-400 font-sans">{field.name}:</span>
                      <span className="text-cyan-300 font-bold whitespace-pre-wrap break-all sm:text-right font-mono">
                        {String(field.value)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
