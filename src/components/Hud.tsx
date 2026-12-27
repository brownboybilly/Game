import React from 'react';
import { HudSnapshot, POWERUP_META, PowerUpType } from '../game/types';
import { PowerUpIcon, SealIcon, ShardIcon, VitalityPip } from './Icons';

interface HudProps {
  snapshot: HudSnapshot;
  onUsePowerUp: (kind: PowerUpType) => void;
  onDash: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onOpenForge: () => void;
  onOpenAchievements: () => void;
}

const POWER_ORDER: PowerUpType[] = ['phase', 'echo', 'chrono', 'anchor'];

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function Hud({
  snapshot,
  onUsePowerUp,
  onDash,
  onToggleMute,
  onPause,
  onRestart,
  onOpenForge,
  onOpenAchievements,
}: HudProps) {
  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 sm:p-5">
      {/* Top Row: Two compact perimeter corner clusters */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Vitality, Seals, Score & Shards */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1" aria-label={`Integrity ${snapshot.hp} of ${snapshot.maxHp}`}>
              {Array.from({ length: snapshot.maxHp }).map((_, i) => (
                <VitalityPip key={i} filled={i < snapshot.hp} />
              ))}
            </div>
            <div className="flex items-center gap-1.5" aria-label={`Seals solved ${snapshot.puzzlesSolved} of ${snapshot.puzzlesTotal}`}>
              {Array.from({ length: snapshot.puzzlesTotal }).map((_, i) => (
                <SealIcon key={i} solved={i < snapshot.puzzlesSolved} />
              ))}
            </div>
          </div>

          <div className="flex items-baseline gap-4 hud-text-shadow">
            <div>
              <div className="text-sm italic text-[#A79A86]">Score</div>
              <div className="font-display text-3xl font-semibold leading-none text-[#ECE2D0]">
                {snapshot.score}
              </div>
            </div>
            <div>
              <div className="text-sm italic text-[#A79A86]">Sector {snapshot.sector}</div>
              <div className="text-sm font-medium leading-tight text-[#C8A35F] whitespace-nowrap">
                {snapshot.biomeName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-[#CFC2AA] hud-text-shadow">
            <span className="inline-flex items-center gap-1">
              <ShardIcon size={12} />
              <span className="font-mono-tabular text-[#C8A35F]">{snapshot.shardsBank}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Secrets <span className="font-mono-tabular text-[#ECE2D0]">{snapshot.secretsFound}/{snapshot.secretsTotal}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{formatTime(snapshot.elapsed)}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline font-mono-tabular text-[#A79A86]">#{snapshot.seedCode}</span>
          </div>
        </div>

        {/* Top-Right: plain words, no icon squares */}
        <div className="flex items-baseline gap-1 pointer-events-auto hud-text-shadow text-[15px]">
          {[
            { label: 'Loadout', title: 'Loadout', action: onOpenForge },
            { label: 'Records', title: 'Records', action: onOpenAchievements },
            { label: snapshot.muted ? 'Sound off' : 'Sound on', title: snapshot.muted ? 'Unmute [M]' : 'Mute [M]', action: onToggleMute },
            { label: 'Restart', title: 'Restart sector [R]', action: onRestart },
            { label: 'Pause', title: 'Pause [P / Esc]', action: onPause },
          ].map((item, i) => (
            <span key={item.label} className="flex items-baseline">
              {i > 0 && <span aria-hidden="true" className="px-1 text-[#A9824A]/70">/</span>}
              <button
                type="button"
                tabIndex={-1}
                title={item.title}
                aria-label={item.title}
                onClick={(e) => { e.currentTarget.blur(); item.action(); }}
                className="text-link px-1 py-1 text-[#ECE2D0] cursor-pointer whitespace-nowrap"
              >
                {item.label}
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Achievement / Secret Toast (non-blocking top center) */}
      {snapshot.recentToast && (
        <div
          role="status"
          className="fixed top-5 left-1/2 animate-toast pointer-events-none z-20 px-5 py-2.5 plate-panel rounded-none flex flex-col items-center text-center min-w-[240px]"
        >
          <span
            className="text-sm italic"
            style={{
              color:
                snapshot.recentToast.kind === 'achievement'
                  ? '#C8A35F'
                  : snapshot.recentToast.kind === 'puzzle'
                  ? '#6FA292'
                  : '#8FB8A6',
            }}
          >
            {snapshot.recentToast.kind === 'achievement'
              ? 'Record entered'
              : snapshot.recentToast.kind === 'puzzle'
              ? 'Vault'
              : 'Secret Found'}
          </span>
          <span className="font-display text-base font-semibold text-[#ECE2D0] mt-0.5">
            {snapshot.recentToast.title}
          </span>
          <span className="text-[11px] text-[#B8AB94]">{snapshot.recentToast.subtitle}</span>
        </div>
      )}

      {/* Bottom-Left: Power-Up Dock & Dash */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex items-center gap-2 pointer-events-auto">
          {POWER_ORDER.map((kind) => {
            const meta = POWERUP_META[kind];
            const count = snapshot.inventory[kind];
            const activeTime = snapshot.activeEffects[kind];
            const disabled = count <= 0;
            return (
              <button
                key={kind}
                type="button"
                tabIndex={-1}
                disabled={disabled}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUsePowerUp(kind);
                }}
                title={`${meta.name} [${meta.key}] — ${meta.effect}`}
                aria-label={`${meta.name}, ${count} charges`}
                className={`btn-plate relative flex items-center gap-2 px-3 py-2 cursor-pointer ${
                  activeTime > 0
                    ? 'bg-[#26302A]/95 border-[#C8A35F]'
                    : disabled
                    ? 'bg-[#1C1611]/75 border-[#A9824A]/15 opacity-55 cursor-not-allowed'
                    : 'bg-[#211A14]/90 border-[#A9824A]/30 hover:border-[#C8A35F] hover:bg-[#2B2118]'
                }`}
              >
                <PowerUpIcon kind={kind} size={20} />
                <div className="flex flex-col items-start leading-tight">
                  <span className="hidden sm:inline text-[11px] font-medium text-[#ECE2D0] whitespace-nowrap">
                    {meta.name.split(' ')[0]}
                  </span>
                  <span className="font-mono-tabular text-[10px] text-[#B8AB94]">
                    {activeTime > 0 ? `${activeTime.toFixed(1)}s` : `[${meta.key}] ×${count}`}
                  </span>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onDash();
            }}
            aria-label={`Dash, ${snapshot.dashCharges} of ${snapshot.maxDashCharges} ready`}
            className="btn-plate flex flex-col items-start justify-center px-3 py-2 bg-[#211A14]/92 cursor-pointer min-w-[72px]"
          >
            <span className="text-[11px] font-medium text-[#C8A35F] leading-tight">
              Dash <span className="font-mono-tabular text-[#ECE2D0]">{snapshot.dashCharges}/{snapshot.maxDashCharges}</span>
            </span>
            <div className="w-full h-1 bg-[#3A2E20] mt-1 overflow-hidden rounded-none">
              <div
                className="h-full bg-[#C8A35F] transition-transform duration-100 origin-left"
                style={{ transform: `scaleX(${snapshot.dashCooldownPct})` }}
              />
            </div>
          </button>
        </div>

        {/* Near-interaction micro prompt (above minimap area on desktop) */}
        {snapshot.nearInteractLabel && (
          <div className="hidden sm:block text-xs font-medium text-[#C8A35F] hud-text-shadow pb-28">
            {snapshot.nearInteractLabel}
          </div>
        )}
      </div>
    </div>
  );
}
