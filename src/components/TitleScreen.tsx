import React from 'react';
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
    <div className="fixed inset-0 z-20 pointer-events-none">
      {/* Scrim weighted to the left, where the title sits. The maze
          stays visible on the right instead of being centred behind text. */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(16,12,9,0.88) 0%, rgba(16,12,9,0.62) 42%, rgba(16,12,9,0.18) 78%, rgba(16,12,9,0.34) 100%)',
        }}
      />

      <div className="relative z-10 flex h-full flex-col justify-between px-6 py-8 sm:pl-[9vw] sm:pr-10 sm:py-12">
        <div className="pointer-events-auto max-w-md">
          <div className="flex items-end gap-4">
            <TitleEmblem />
            <p className="pb-1 text-sm italic text-[#B8AB94] hud-text-shadow">
              Plate I
              <br />
              a fractal maze, in sectors
            </p>
          </div>

          <h1 className="font-display mt-7 text-[#ECE2D0] hud-text-shadow leading-[0.92]">
            <span className="block text-5xl sm:text-7xl font-semibold tracking-[0.01em]">Paradox</span>
            <span className="block text-5xl sm:text-7xl font-normal italic text-[#C8A35F]">Vault</span>
          </h1>

          <div className="mt-5 h-px w-56 bg-[#A9824A]/70" />
          <p className="mt-4 max-w-sm text-[15px] leading-snug text-[#D8CCB4] hud-text-shadow">
            Find the seals, mind the pendulums, and get out before the
            geometry notices you.
          </p>

          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="btn-primary mt-8 min-w-[210px] px-7 py-3 text-left text-lg font-semibold cursor-pointer"
          >
            Descend <span aria-hidden="true" className="float-right pl-8">→</span>
          </button>

          <div className="mt-7 w-64">
            <button
              type="button"
              onClick={onOpenForge}
              className="ledger-row flex w-full items-baseline justify-between py-2 text-left text-[15px] text-[#ECE2D0] cursor-pointer hud-text-shadow"
            >
              <span>Loadout</span>
              <span className="text-sm italic text-[#A79A86]">boon, sigil, charges</span>
            </button>
            <button
              type="button"
              onClick={onOpenAchievements}
              className="ledger-row flex w-full items-baseline justify-between py-2 text-left text-[15px] text-[#ECE2D0] cursor-pointer hud-text-shadow"
            >
              <span>Records</span>
              <span className="text-sm italic text-[#A79A86]">
                {achievementsUnlocked} of {achievementsTotal} entered
              </span>
            </button>
          </div>

          {bestScore > 0 && (
            <p className="mt-6 text-sm italic text-[#A79A86] hud-text-shadow">
              Best score {bestScore}, deepest sector {deepestSector}.
            </p>
          )}
        </div>

        <p className="text-sm italic text-[#B8AB94] hud-text-shadow">
          Drag or WASD to move. Space to dash. Tap or E for mirrors.
          Keys 1 to 4 spend a charge. Esc pauses.
        </p>
      </div>
    </div>
  );
}
