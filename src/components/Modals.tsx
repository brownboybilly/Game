import React, { useState } from 'react';
import { X, Check, Lock } from 'lucide-react';
import {
  ACHIEVEMENTS,
  BOON_META,
  BoonId,
  HudSnapshot,
  POWERUP_META,
  PowerUpType,
  SIGIL_COLORS,
  SigilStyle,
} from '../game/types';
import { PowerUpIcon, ShardIcon } from './Icons';

interface PauseModalProps {
  snapshot: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onNewSeed: () => void;
  onOpenForge: () => void;
  onOpenAchievements: () => void;
  onTitle: () => void;
  onLaunchSeed: (seedCode: string) => void;
}

export function PauseModal({
  snapshot,
  onResume,
  onRestart,
  onNewSeed,
  onOpenForge,
  onOpenAchievements,
  onTitle,
  onLaunchSeed,
}: PauseModalProps) {
  const [seedInput, setSeedInput] = useState(snapshot.seedCode);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#06090F]/72 p-4">
      <div className="plate-panel animate-modal w-full max-w-md rounded-sm p-6 sm:p-7">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-[0.08em] text-[#F2ECE1]">
              Paused
            </h2>
            <p className="text-xs text-[#9AA6B5] mt-1">
              Sector {snapshot.sector} · {snapshot.biomeName} · Seed <span className="font-mono-tabular text-[#E4C57E]">#{snapshot.seedCode}</span>
            </p>
          </div>
          <button
            type="button"
            aria-label="Resume game"
            onClick={onResume}
            className="w-8 h-8 flex items-center justify-center text-[#9AA6B5] hover:text-[#F2ECE1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 text-sm font-semibold tracking-wider uppercase text-[#0E131B] bg-[#E4C57E] hover:bg-[#F0D594] rounded-sm cursor-pointer transition-colors"
          >
            Resume
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="py-2.5 text-xs font-medium text-[#F2ECE1] border border-[#C9A255]/30 hover:border-[#E4C57E] rounded-sm cursor-pointer transition-colors"
            >
              Restart Sector
            </button>
            <button
              type="button"
              onClick={onNewSeed}
              className="py-2.5 text-xs font-medium text-[#F2ECE1] border border-[#C9A255]/30 hover:border-[#E4C57E] rounded-sm cursor-pointer transition-colors"
            >
              New Secret Maze
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenForge}
              className="py-2.5 text-xs font-medium text-[#E4C57E] border border-[#C9A255]/25 hover:border-[#E4C57E] rounded-sm cursor-pointer transition-colors"
            >
              Custom Power-Ups
            </button>
            <button
              type="button"
              onClick={onOpenAchievements}
              className="py-2.5 text-xs font-medium text-[#E4C57E] border border-[#C9A255]/25 hover:border-[#E4C57E] rounded-sm cursor-pointer transition-colors"
            >
              Achievements ({snapshot.achievementsUnlocked.length}/{ACHIEVEMENTS.length})
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onLaunchSeed(seedInput);
          }}
          className="mt-5 pt-4 border-t border-[#C9A255]/20 flex items-center gap-2"
        >
          <label htmlFor="seed-code-input" className="text-[11px] text-[#9AA6B5] whitespace-nowrap">
            Load Seed
          </label>
          <input
            id="seed-code-input"
            type="text"
            value={seedInput}
            onChange={(e) => setSeedInput(e.target.value.toUpperCase().slice(0, 8))}
            className="flex-1 bg-[#0B1018] border border-[#C9A255]/25 rounded-sm px-2.5 py-1.5 text-xs font-mono-tabular text-[#F2ECE1] focus:outline-none focus:border-[#E4C57E]"
          />
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-medium text-[#E4C57E] border border-[#C9A255]/35 hover:border-[#E4C57E] rounded-sm cursor-pointer"
          >
            Go
          </button>
        </form>

        <button
          type="button"
          onClick={onTitle}
          className="mt-4 w-full py-2 text-xs text-[#9AA6B5] hover:text-[#F2ECE1] cursor-pointer transition-colors"
        >
          Return to Title
        </button>
      </div>
    </div>
  );
}

interface StatusModalProps {
  snapshot: HudSnapshot;
  mode: 'sector_clear' | 'gameover';
  onPrimary: () => void;
  onTitle: () => void;
}

export function StatusModal({ snapshot, mode, onPrimary, onTitle }: StatusModalProps) {
  const isClear = mode === 'sector_clear';
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#06090F]/76 p-4">
      <div className="plate-panel animate-modal w-full max-w-md rounded-sm p-7 text-center">
        <div
          className="text-[11px] tracking-[0.16em] uppercase font-semibold"
          style={{ color: isClear ? '#59C2B5' : '#D95D43' }}
        >
          {isClear ? `Sector ${snapshot.sector} Cleared` : 'Hull Integrity Lost'}
        </div>
        <h2 className="font-display text-3xl font-semibold tracking-[0.08em] text-[#F2ECE1] mt-1">
          {isClear ? 'Vault Unsealed' : 'Run Ended'}
        </h2>
        <p className="text-xs text-[#9AA6B5] mt-1">
          {snapshot.biomeName} · Seed <span className="font-mono-tabular">#{snapshot.seedCode}</span>
        </p>

        <div className="grid grid-cols-3 gap-3 mt-6 pt-5 pb-5 border-y border-[#C9A255]/20">
          <div>
            <div className="text-[10px] tracking-wider uppercase text-[#9AA6B5]">Score</div>
            <div className="font-mono-tabular text-xl font-semibold text-[#E4C57E] mt-1">
              {snapshot.score}
            </div>
          </div>
          <div>
            <div className="text-[10px] tracking-wider uppercase text-[#9AA6B5]">
              {isClear ? 'Secrets' : 'Seals'}
            </div>
            <div className="font-mono-tabular text-xl font-semibold text-[#F2ECE1] mt-1">
              {isClear
                ? `${snapshot.secretsFound}/${snapshot.secretsTotal}`
                : `${snapshot.puzzlesSolved}/${snapshot.puzzlesTotal}`}
            </div>
          </div>
          <div>
            <div className="text-[10px] tracking-wider uppercase text-[#9AA6B5]">
              {isClear ? 'Damage' : 'Best'}
            </div>
            <div className="font-mono-tabular text-xl font-semibold text-[#F2ECE1] mt-1">
              {isClear ? snapshot.damageTakenRun : snapshot.bestScore}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-start="true"
          onClick={onPrimary}
          className="mt-6 w-full py-3 text-sm font-semibold tracking-[0.12em] uppercase text-[#0E131B] bg-[#E4C57E] hover:bg-[#F0D594] rounded-sm cursor-pointer transition-colors"
        >
          {isClear ? `Descend to Sector ${snapshot.sector + 1}` : 'Try Again'}
        </button>
        <button
          type="button"
          onClick={onTitle}
          className="mt-3 w-full py-2 text-xs text-[#9AA6B5] hover:text-[#F2ECE1] cursor-pointer transition-colors"
        >
          Return to Title
        </button>
      </div>
    </div>
  );
}

interface ForgeModalProps {
  snapshot: HudSnapshot;
  onSelectBoon: (boon: BoonId) => void;
  onSelectSigil: (sigil: SigilStyle) => void;
  onUpgradeCharge: (kind: PowerUpType) => void;
  onClose: () => void;
}

export function ForgeModal({
  snapshot,
  onSelectBoon,
  onSelectSigil,
  onUpgradeCharge,
  onClose,
}: ForgeModalProps) {
  const boonList = Object.values(BOON_META);
  const sigilKeys = Object.keys(SIGIL_COLORS) as SigilStyle[];
  const powers: PowerUpType[] = ['phase', 'echo', 'chrono', 'anchor'];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090F]/76 p-4">
      <div className="plate-panel animate-modal w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-sm p-6 sm:p-7">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-[0.08em] text-[#F2ECE1]">
              Custom Power-Up Kit
            </h2>
            <p className="text-xs text-[#9AA6B5] mt-1">
              Tune your core boon, sigil finish, and starting charges using collected Relic Shards.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-sm font-mono-tabular text-[#E4C57E]">
              <ShardIcon size={14} />
              {snapshot.shardsBank}
            </span>
            <button
              type="button"
              aria-label="Close custom power-ups"
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center text-[#9AA6B5] hover:text-[#F2ECE1] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <section className="mt-6">
          <h3 className="text-[11px] tracking-[0.14em] uppercase text-[#C9A255] mb-3">
            Active Core Boon
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {boonList.map((b) => {
              const selected = snapshot.customLoadout.boon === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBoon(b.id)}
                  className={`text-left p-3.5 rounded-sm border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#1C2736] border-[#E4C57E]'
                      : 'bg-[#0D131D]/75 border-[#C9A255]/22 hover:border-[#C9A255]/55'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#F2ECE1]">{b.name}</span>
                    {selected && <Check className="w-4 h-4 text-[#E4C57E]" />}
                  </div>
                  <p className="text-xs text-[#59C2B5] mt-1">{b.benefit}</p>
                  <p className="text-[11px] text-[#9AA6B5] mt-0.5">Tradeoff: {b.tradeoff}</p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-6">
          <h3 className="text-[11px] tracking-[0.14em] uppercase text-[#C9A255] mb-3">
            Core Sigil Finish
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {sigilKeys.map((sk) => {
              const sc = SIGIL_COLORS[sk];
              const selected = snapshot.customLoadout.sigil === sk;
              return (
                <button
                  key={sk}
                  type="button"
                  onClick={() => onSelectSigil(sk)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-sm border text-xs cursor-pointer transition-colors ${
                    selected
                      ? 'border-[#E4C57E] bg-[#1C2736] text-[#F2ECE1]'
                      : 'border-[#C9A255]/22 bg-[#0D131D]/75 text-[#B4BDCA] hover:border-[#C9A255]/55'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: sc.core, border: `1px solid ${sc.accent}` }}
                  />
                  <span>{sc.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-6">
          <h3 className="text-[11px] tracking-[0.14em] uppercase text-[#C9A255] mb-3">
            Forge Bonus Starting Charges
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {powers.map((kind) => {
              const meta = POWERUP_META[kind];
              const extra = snapshot.customLoadout.extraCharges[kind];
              const maxed = extra >= 3;
              const canAfford = snapshot.shardsBank >= meta.costShards && !maxed;
              return (
                <div
                  key={kind}
                  className="flex items-center justify-between gap-3 p-3 rounded-sm border border-[#C9A255]/20 bg-[#0D131D]/75"
                >
                  <div className="flex items-center gap-2.5">
                    <PowerUpIcon kind={kind} size={22} />
                    <div>
                      <div className="text-xs font-semibold text-[#F2ECE1]">{meta.name}</div>
                      <div className="text-[11px] text-[#9AA6B5]">
                        Bonus: <span className="font-mono-tabular text-[#E4C57E]">+{extra}/3</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onUpgradeCharge(kind)}
                    className={`px-3 py-1.5 text-[11px] font-medium rounded-sm transition-colors whitespace-nowrap ${
                      maxed
                        ? 'text-[#59C2B5] border border-[#59C2B5]/35 cursor-default'
                        : canAfford
                        ? 'text-[#0E131B] bg-[#E4C57E] hover:bg-[#F0D594] cursor-pointer'
                        : 'text-[#6C7787] border border-[#C9A255]/15 cursor-not-allowed'
                    }`}
                  >
                    {maxed ? 'Maxed' : `+1 (${meta.costShards} Shards)`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 text-xs font-semibold tracking-wider uppercase text-[#0E131B] bg-[#E4C57E] hover:bg-[#F0D594] rounded-sm cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

interface AchievementsModalProps {
  unlocked: string[];
  onClose: () => void;
}

export function AchievementsModal({ unlocked, onClose }: AchievementsModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090F]/76 p-4">
      <div className="plate-panel animate-modal w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-sm p-6 sm:p-7">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-[0.08em] text-[#F2ECE1]">
              Achievements Ledger
            </h2>
            <p className="text-xs text-[#9AA6B5] mt-1">
              <span className="font-mono-tabular text-[#E4C57E]">{unlocked.length}/{ACHIEVEMENTS.length}</span> discovered · Hidden feats grant +1 Relic Shard.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close achievements"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-[#9AA6B5] hover:text-[#F2ECE1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ACHIEVEMENTS.map((a) => {
            const isUnlocked = unlocked.includes(a.id);
            return (
              <div
                key={a.id}
                className={`p-3.5 rounded-sm border ${
                  isUnlocked
                    ? 'bg-[#192630]/90 border-[#E4C57E]/65'
                    : 'bg-[#0D121A]/75 border-[#C9A255]/18'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      isUnlocked ? 'text-[#F2ECE1]' : 'text-[#8C98A8]'
                    }`}
                  >
                    {isUnlocked || !a.secret ? a.title : 'Secret Feat'}
                  </span>
                  {isUnlocked ? (
                    <Check className="w-4 h-4 text-[#59C2B5] shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#647080] shrink-0" />
                  )}
                </div>
                <p className="text-xs mt-1 text-[#AEB7C4]">
                  {isUnlocked ? a.description : a.hint}
                </p>
                {!isUnlocked && a.secret && (
                  <p className="text-[10px] tracking-wider uppercase text-[#C9A255]/75 mt-1.5">
                    Hidden Discovery
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 text-xs font-semibold tracking-wider uppercase text-[#0E131B] bg-[#E4C57E] hover:bg-[#F0D594] rounded-sm cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
