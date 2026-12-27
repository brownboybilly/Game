import React from 'react';
import { Volume2, VolumeX, Pause, RotateCcw, Sliders, Trophy } from 'lucide-react';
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
              <div className="text-[10px] tracking-[0.14em] uppercase text-[#9AA6B5]">Score</div>
              <div className="font-mono-tabular text-2xl font-semibold leading-none text-[#F2ECE1]">
                {snapshot.score}
              </div>
            </div>
            <div>
              <div className="text-[10px] tracking-[0.14em] uppercase text-[#9AA6B5]">Sector {snapshot.sector}</div>
              <div className="text-sm font-medium leading-tight text-[#E4C57E] whitespace-nowrap">
                {snapshot.biomeName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-[#C2C9D4] hud-text-shadow">
            <span className="inline-flex items-center gap-1">
              <ShardIcon size={12} />
              <span className="font-mono-tabular text-[#E4C57E]">{snapshot.shardsBank}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Secrets <span className="font-mono-tabular text-[#F2ECE1]">{snapshot.secretsFound}/{snapshot.secretsTotal}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{formatTime(snapshot.elapsed)}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline font-mono-tabular text-[#9AA6B5]">#{snapshot.seedCode}</span>
          </div>
        </div>

        {/* Top-Right: Compact Utility Icon Cluster */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Custom Power-Ups"
            title="Custom Power-Ups"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenForge();
            }}
            className="w-9 h-9 flex items-center justify-center bg-[#101620]/90 border border-[#C9A255]/30 text-[#E4C57E] hover:border-[#E4C57E] hover:bg-[#192231] transition-colors rounded-sm cursor-pointer"
          >
            <Sliders className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Achievements"
            title="Achievements"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAchievements();
            }}
            className="w-9 h-9 flex items-center justify-center bg-[#101620]/90 border border-[#C9A255]/30 text-[#E4C57E] hover:border-[#E4C57E] hover:bg-[#192231] transition-colors rounded-sm cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={snapshot.muted ? 'Unmute audio' : 'Mute audio'}
            title={snapshot.muted ? 'Unmute [M]' : 'Mute [M]'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-9 h-9 flex items-center justify-center bg-[#101620]/90 border border-[#C9A255]/30 text-[#F2ECE1] hover:border-[#E4C57E] hover:bg-[#192231] transition-colors rounded-sm cursor-pointer"
          >
            {snapshot.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart sector"
            title="Restart Sector [R]"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-9 h-9 flex items-center justify-center bg-[#101620]/90 border border-[#C9A255]/30 text-[#F2ECE1] hover:border-[#E4C57E] hover:bg-[#192231] transition-colors rounded-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause game"
            title="Pause [P / Esc]"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-9 h-9 flex items-center justify-center bg-[#101620]/90 border border-[#C9A255]/30 text-[#F2ECE1] hover:border-[#E4C57E] hover:bg-[#192231] transition-colors rounded-sm cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Achievement / Secret Toast (non-blocking top center) */}
      {snapshot.recentToast && (
        <div
          role="status"
          className="fixed top-5 left-1/2 animate-toast pointer-events-none z-20 px-5 py-2.5 plate-panel rounded-sm flex flex-col items-center text-center min-w-[240px]"
        >
          <span
            className="text-[10px] tracking-[0.16em] uppercase font-semibold"
            style={{
              color:
                snapshot.recentToast.kind === 'achievement'
                  ? '#E4C57E'
                  : snapshot.recentToast.kind === 'puzzle'
                  ? '#59C2B5'
                  : '#7DD3C8',
            }}
          >
            {snapshot.recentToast.kind === 'achievement'
              ? 'Achievement Unlocked'
              : snapshot.recentToast.kind === 'puzzle'
              ? 'Vault Status'
              : 'Secret Found'}
          </span>
          <span className="font-display text-sm font-semibold text-[#F2ECE1] mt-0.5">
            {snapshot.recentToast.title}
          </span>
          <span className="text-[11px] text-[#AEB7C4]">{snapshot.recentToast.subtitle}</span>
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
                className={`relative flex items-center gap-2 px-2.5 py-2 rounded-sm border transition-colors cursor-pointer ${
                  activeTime > 0
                    ? 'bg-[#192834]/95 border-[#E4C57E]'
                    : disabled
                    ? 'bg-[#0E131B]/75 border-[#C9A255]/15 opacity-55 cursor-not-allowed'
                    : 'bg-[#101620]/90 border-[#C9A255]/30 hover:border-[#E4C57E] hover:bg-[#192231]'
                }`}
              >
                <PowerUpIcon kind={kind} size={20} />
                <div className="flex flex-col items-start leading-tight">
                  <span className="hidden sm:inline text-[11px] font-medium text-[#F2ECE1] whitespace-nowrap">
                    {meta.name.split(' ')[0]}
                  </span>
                  <span className="font-mono-tabular text-[10px] text-[#AEB7C4]">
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
            className="flex flex-col items-start justify-center px-3 py-2 rounded-sm bg-[#101620]/90 border border-[#C9A255]/30 hover:border-[#E4C57E] transition-colors cursor-pointer min-w-[66px]"
          >
            <span className="text-[11px] font-medium text-[#E4C57E] leading-tight">
              Dash <span className="font-mono-tabular text-[#F2ECE1]">{snapshot.dashCharges}/{snapshot.maxDashCharges}</span>
            </span>
            <div className="w-full h-1 bg-[#243040] mt-1 overflow-hidden rounded-full">
              <div
                className="h-full bg-[#E4C57E] transition-transform duration-100 origin-left"
                style={{ transform: `scaleX(${snapshot.dashCooldownPct})` }}
              />
            </div>
          </button>
        </div>

        {/* Near-interaction micro prompt (above minimap area on desktop) */}
        {snapshot.nearInteractLabel && (
          <div className="hidden sm:block text-xs font-medium text-[#E4C57E] hud-text-shadow pb-28">
            {snapshot.nearInteractLabel}
          </div>
        )}
      </div>
    </div>
  );
}
