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
      <div className="p-8 rounded border border-slate-800/80 bg-slate-950/60 font-mono text-center text-xs text-slate-500">
        <Layers className="w-8 h-8 mx-auto mb-2 text-slate-700" />
        <p className="uppercase tracking-wider">NO PACKET SELECTED</p>
        <p className="text-[11px] text-slate-600 mt-1">
          Click any packet from the table above to inspect its protocol layers.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full rounded border border-cyan-500/30 bg-slate-950/90 font-mono text-xs overflow-hidden shadow-2xl">
      <div className="px-3.5 py-2 bg-slate-900/90 border-b border-cyan-500/30 flex items-center justify-between text-slate-400 text-[10px] uppercase tracking-wider font-semibold">
        <span>PACKET DETAILS // FRAME #{packet.number}</span>
        <span className="text-cyan-400">{packet.protocol}</span>
      </div>

      <div className="p-2 space-y-1.5 max-h-[260px] overflow-y-auto scrollbar-thin">
        {packet.layers.map((layer) => {
          const isCollapsed = !!collapsedLayers[layer.name];

          return (
            <div
              key={layer.name}
              className="rounded bg-slate-900/50 border border-slate-800/80 overflow-hidden"
            >
              {/* Layer Title Bar */}
              <button
                type="button"
                onClick={() => toggleLayer(layer.name)}
                className="w-full px-2.5 py-1.5 flex items-center gap-2 text-left hover:bg-slate-800/60 transition-colors text-slate-200 select-none group"
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5 text-cyan-400 shrink-0 group-hover:scale-110 transition-transform" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-cyan-400 shrink-0 group-hover:scale-110 transition-transform" />
                )}
                <span className="font-semibold text-xs tracking-wide group-hover:text-cyan-300 transition-colors">
                  {layer.title}
                </span>
              </button>

              {/* Layer Fields */}
              {!isCollapsed && (
                <div className="px-7 py-2 border-t border-slate-800/60 bg-slate-950/60 space-y-1">
                  {layer.fields.map((field, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col sm:flex-row sm:items-baseline justify-between text-[11px] gap-1 hover:bg-slate-900/40 px-1 py-0.5 rounded transition-colors"
                    >
                      <span className="text-slate-400">{field.name}:</span>
                      <span className="text-cyan-300 font-bold whitespace-pre-wrap break-all sm:text-right">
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
