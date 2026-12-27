"use client";

import dynamic from "next/dynamic";

const HeroSceneCanvas = dynamic(() => import("./hero-scene-canvas"), {
  ssr: false,
  loading: () => (
    <div aria-hidden="true" className="absolute inset-0 grid place-items-center">
      <div className="h-[56%] w-[56%] animate-pulse-soft rounded-full bg-lime/55 blur-2xl" />
    </div>
  ),
});

/**
 * Lightweight shell around the WebGL hero object: paints the soft ambient
 * glows immediately (so there is never a blank hole) while the Three.js
 * scene loads in its own client-only chunk.
 */
export function HeroScene() {
  return (
    <div
      data-hero-scene
      className="relative isolate mx-auto h-[clamp(262px,66vw,334px)] w-full max-w-[430px] lg:h-[clamp(330px,56svh,520px)] lg:max-w-none"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-1/2 h-[86%] w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_38%_32%,color-mix(in_srgb,var(--lime)_80%,transparent),transparent_68%)] opacity-90 blur-2xl" />
        <div className="absolute right-[5%] top-[10%] h-[34%] w-[34%] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--peach)_75%,transparent),transparent_70%)] blur-2xl" />
        <div className="absolute bottom-[8%] left-[10%] h-[26%] w-[26%] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--lavender)_45%,transparent),transparent_70%)] blur-2xl" />
      </div>
      <HeroSceneCanvas />
    </div>
  );
}
