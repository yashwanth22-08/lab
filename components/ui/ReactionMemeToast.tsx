"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { X, AlertCircle, CheckCircle2 } from "lucide-react";

export interface ReactionToastData {
  image: string;
  title: string;
  subtitle: string;
  variant: "wrong" | "correct";
}

interface ReactionMemeToastProps {
  reaction: ReactionToastData | null;
  onClose: () => void;
  durationMs?: number;
}

export function ReactionMemeToast({
  reaction,
  onClose,
  durationMs = 5000,
}: ReactionMemeToastProps) {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!reaction) {
      setProgress(100);
      return;
    }

    setProgress(100);
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / durationMs) * 100);
      setProgress(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [reaction, durationMs]);

  return (
    <AnimatePresence>
      {reaction && (
        <motion.div
          initial={{ opacity: 0, x: 100, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 100, scale: 0.9 }}
          transition={{ type: "spring", stiffness: 350, damping: 25 }}
          className="fixed bottom-6 right-6 z-50 max-w-sm w-full font-mono pointer-events-auto"
        >
          <div
            className={`relative overflow-hidden rounded-xl border bg-slate-950/95 backdrop-blur-xl shadow-2xl p-3.5 ${
              reaction.variant === "correct"
                ? "border-emerald-500/80 shadow-[0_0_35px_rgba(16,185,129,0.35)]"
                : "border-rose-500/80 shadow-[0_0_35px_rgba(244,63,94,0.35)]"
            }`}
          >
            {/* Top Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-2 right-2 p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors z-20"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header Status */}
            <div className="flex items-center gap-1.5 mb-2.5">
              {reaction.variant === "correct" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span
                className={`text-[11px] font-bold tracking-wider uppercase ${
                  reaction.variant === "correct" ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {reaction.title}
              </span>
            </div>

            {/* Meme Image Container */}
            <div className="relative w-full h-56 rounded-lg overflow-hidden border border-slate-800 bg-black/60 shadow-inner">
              <img
                src={reaction.image}
                alt={reaction.title}
                className="w-full h-full object-cover object-center"
              />
            </div>

            {/* Caption */}
            <p className="mt-2 text-[11px] text-slate-300 font-sans leading-tight">
              {reaction.subtitle}
            </p>

            {/* Animated 5-second countdown progress bar */}
            <div className="mt-2.5 h-1 w-full bg-slate-800/80 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${
                  reaction.variant === "correct"
                    ? "bg-gradient-to-r from-emerald-500 to-cyan-400"
                    : "bg-gradient-to-r from-rose-500 to-amber-400"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
