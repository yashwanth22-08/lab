"use client";

import React from "react";
import dynamic from "next/dynamic";

const Particles = dynamic(() => import("@/components/ui/Particles"), {
  ssr: false,
});

export function CyberBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none -z-10 overflow-hidden opacity-60"
    >
      <Particles
        particleColors={["#00f0ff", "#3b82f6", "#8b5cf6", "#00ff9d"]}
        particleCount={180}
        particleSpread={12}
        speed={0.12}
        particleBaseSize={90}
        moveParticlesOnHover={true}
        particleHoverFactor={0.8}
        alphaParticles={true}
        disableRotation={false}
      />
    </div>
  );
}
