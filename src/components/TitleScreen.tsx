import React from 'react';
import { Sliders, Trophy } from 'lucide-react';
import { TitleEmblem } from './Icons';

interface TitleScreenProps {
  bestScore: number;
  deepestSector: number;
  achievementsUnlocked: number;
  achievementsTotal: number;
  onStart: () => void;
  onOpenForge: () => void;
  onOpenAchievements: () => void;
}

export function TitleScreen({
  bestScore,
  deepestSector,
  achievementsUnlocked,
  achievementsTotal,
  onStart,
  onOpenForge,
  onOpenAchievements,
}: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-10 pointer-events-none">
      {/* Subtle scrim strictly behind centered focal lockup (no backdrop-blur over live canvas) */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(10,14,22,0.78) 0%, rgba(10,14,22,0.48) 44%, rgba(10,14,22,0.72) 100%)',
        }}
      />

      <div className="relative z-10 h-6" />

      <div className="relative z-10 flex flex-col items-center pointer-events-auto">
        <TitleEmblem />

        <div className="mt-8 flex flex-col sm:flex-row items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="min-w-[180px] px-8 py-3.5 text-sm font-semibold tracking-[0.14em] uppercase text-[#0E131B] bg-[#E4C57E] hover:bg-[#F0D594] transition-colors cursor-pointer rounded-sm shadow-[0_6px_26px_rgba(228,197,126,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2ECE1] whitespace-nowrap"
          >
            Enter Maze
          </button>
        </div>

        <div className="mt-4 flex items-center gap-6 text-xs font-medium tracking-wide text-[#D5CEBF]">
          <button
            type="button"
            onClick={onOpenForge}
            className="flex items-center gap-1.5 py-2 px-1 hover:text-[#E4C57E] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E4C57E] whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Custom Power-Ups</span>
          </button>
          <span aria-hidden="true" className="text-[#C9A255]/45">·</span>
          <button
            type="button"
            onClick={onOpenAchievements}
            className="flex items-center gap-1.5 py-2 px-1 hover:text-[#E4C57E] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E4C57E] whitespace-nowrap"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>
              Achievements <span className="font-mono-tabular">{achievementsUnlocked}/{achievementsTotal}</span>
            </span>
          </button>
        </div>

        {bestScore > 0 && (
          <div className="mt-6 flex items-center gap-3 text-xs text-[#9AA6B5]">
            <span>
              Best <strong className="font-mono-tabular text-[#E4C57E] font-medium">{bestScore}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Deepest <strong className="font-mono-tabular text-[#F2ECE1] font-medium">Sector {deepestSector}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Single flat borderless control hint line in bottom safe margin */}
      <div className="relative z-10 text-xs tracking-wide text-[#AEB7C4] hud-text-shadow text-center">
        Drag / WASD Move · Space Dash · Tap / E Mirror · 1–4 Power-Ups · Esc Pause
      </div>
    </div>
  );
}
