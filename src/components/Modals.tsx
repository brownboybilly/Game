import React, { useState } from 'react';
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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#100C09]/72 p-4">
      <div className="plate-panel animate-modal w-full max-w-md p-7 sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#ECE2D0]">
              Paused
            </h2>
            <p className="text-xs text-[#A79A86] mt-1">
              Sector {snapshot.sector} · {snapshot.biomeName} · Seed <span className="font-mono-tabular text-[#C8A35F]">#{snapshot.seedCode}</span>
            </p>
          </div>
          <button
            type="button"
            aria-label="Resume game"
            onClick={onResume}
            className="w-8 h-8 flex items-center justify-center text-[#A79A86] hover:text-[#ECE2D0] cursor-pointer"
          >
            <span aria-hidden="true" className="text-lg leading-none">×</span>
          </button>
        </div>

        <div className="mt-6 flex flex-col">
          <button
            type="button"
            onClick={onResume}
            className="btn-primary w-full py-3 text-left px-4 text-base font-semibold cursor-pointer"
          >
            Resume
          </button>
          <div className="flex flex-col">
            <button
              type="button"
              onClick={onRestart}
              className="ledger-row w-full py-2.5 text-left text-[15px] text-[#ECE2D0] cursor-pointer"
            >
              Restart sector
            </button>
            <button
              type="button"
              onClick={onNewSeed}
              className="ledger-row w-full py-2.5 text-left text-[15px] text-[#ECE2D0] cursor-pointer"
            >
              New maze
            </button>
          </div>
          <div className="flex flex-col">
            <button
              type="button"
              onClick={onOpenForge}
              className="ledger-row w-full py-2.5 text-left text-[15px] text-[#ECE2D0] cursor-pointer"
            >
              Loadout
            </button>
            <button
              type="button"
              onClick={onOpenAchievements}
              className="ledger-row w-full py-2.5 text-left text-[15px] text-[#ECE2D0] cursor-pointer"
            >
              Records ({snapshot.achievementsUnlocked.length}/{ACHIEVEMENTS.length})
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onLaunchSeed(seedInput);
          }}
          className="mt-5 pt-4 border-t border-[#A9824A]/20 flex items-center gap-2"
        >
          <label htmlFor="seed-code-input" className="text-[11px] text-[#A79A86] whitespace-nowrap">
            Seed
          </label>
          <input
            id="seed-code-input"
            type="text"
            value={seedInput}
            onChange={(e) => setSeedInput(e.target.value.toUpperCase().slice(0, 8))}
            className="flex-1 bg-[#17110D] border border-[#A9824A]/25 rounded-none px-2.5 py-1.5 text-xs font-mono-tabular text-[#ECE2D0] focus:outline-none focus:border-[#C8A35F]"
          />
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-medium text-[#C8A35F] border border-[#A9824A]/35 hover:border-[#C8A35F] rounded-none cursor-pointer"
          >
            Load
          </button>
        </form>

        <button
          type="button"
          onClick={onTitle}
          className="mt-4 w-full py-2 text-xs text-[#A79A86] hover:text-[#ECE2D0] cursor-pointer transition-colors"
        >
          Back to the title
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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#100C09]/76 p-4">
      <div className="plate-panel animate-modal w-full max-w-md p-7 sm:p-8">
        <div
          className="text-sm italic"
          style={{ color: isClear ? '#6FA292' : '#B6533C' }}
        >
          {isClear ? `Sector ${snapshot.sector} Cleared` : 'The run is over'}
        </div>
        <h2 className="font-display text-4xl font-semibold text-[#ECE2D0] mt-1">
          {isClear ? 'Sector cleared' : 'Run ended'}
        </h2>
        <p className="text-xs text-[#A79A86] mt-1">
          {snapshot.biomeName} · Seed <span className="font-mono-tabular">#{snapshot.seedCode}</span>
        </p>

        <div className="grid grid-cols-3 gap-3 mt-6 pt-5 pb-5 border-y border-[#A9824A]/20">
          <div>
            <div className="text-sm italic text-[#A79A86]">Score</div>
            <div className="font-display text-2xl font-semibold text-[#C8A35F] mt-1">
              {snapshot.score}
            </div>
          </div>
          <div>
            <div className="text-sm italic text-[#A79A86]">
              {isClear ? 'Secrets' : 'Seals'}
            </div>
            <div className="font-display text-2xl font-semibold text-[#ECE2D0] mt-1">
              {isClear
                ? `${snapshot.secretsFound}/${snapshot.secretsTotal}`
                : `${snapshot.puzzlesSolved}/${snapshot.puzzlesTotal}`}
            </div>
          </div>
          <div>
            <div className="text-sm italic text-[#A79A86]">
              {isClear ? 'Damage' : 'Best'}
            </div>
            <div className="font-display text-2xl font-semibold text-[#ECE2D0] mt-1">
              {isClear ? snapshot.damageTakenRun : snapshot.bestScore}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-start="true"
          onClick={onPrimary}
          className="btn-primary mt-6 w-full py-3 px-4 text-left text-base font-semibold cursor-pointer"
        >
          {isClear ? `Descend to Sector ${snapshot.sector + 1}` : 'Try again'}
        </button>
        <button
          type="button"
          onClick={onTitle}
          className="mt-3 w-full py-2 text-xs text-[#A79A86] hover:text-[#ECE2D0] cursor-pointer transition-colors"
        >
          Back to the title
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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#100C09]/76 p-4">
      <div className="plate-panel animate-modal w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#ECE2D0]">
              Loadout
            </h2>
            <p className="text-xs text-[#A79A86] mt-1">
              Choose a boon and a sigil finish, and spend shards on starting charges.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-sm font-mono-tabular text-[#C8A35F]">
              <ShardIcon size={14} />
              {snapshot.shardsBank}
            </span>
            <button
              type="button"
              aria-label="Close loadout"
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center text-[#A79A86] hover:text-[#ECE2D0] cursor-pointer"
            >
              <span aria-hidden="true" className="text-lg leading-none">×</span>
            </button>
          </div>
        </div>

        <section className="mt-5">
          <h3 className="text-base italic text-[#C8A35F] mb-2">
            Boon
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
            {boonList.map((b) => {
              const selected = snapshot.customLoadout.boon === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBoon(b.id)}
                  className={`ledger-row text-left py-2 pl-3 pr-1 cursor-pointer border-l-2 ${selected ? 'border-l-[#C8A35F] bg-[#A9824A]/10' : 'border-l-transparent'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#ECE2D0]">{b.name}</span>
                    {selected && <span className="text-sm italic text-[#C8A35F]">in use</span>}
                  </div>
                  <p className="text-xs text-[#6FA292] mt-1">{b.benefit}</p>
                  <p className="text-[11px] text-[#A79A86] mt-0.5">Costs you: {b.tradeoff}</p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-5">
          <h3 className="text-base italic text-[#C8A35F] mb-2">
            Sigil finish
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
                  className={`btn-plate flex items-center gap-2 px-3 py-1.5 text-[15px] cursor-pointer ${selected ? 'bg-[#2E2418] text-[#ECE2D0]' : 'bg-[#1D1712]/80 text-[#C4B69C]'}`}
                >
                  <span
                    className="w-3 h-3 rounded-none"
                    style={{ backgroundColor: sc.core, border: `1px solid ${sc.accent}` }}
                  />
                  <span>{sc.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-5">
          <h3 className="text-base italic text-[#C8A35F] mb-2">
            Starting charges
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
            {powers.map((kind) => {
              const meta = POWERUP_META[kind];
              const extra = snapshot.customLoadout.extraCharges[kind];
              const maxed = extra >= 3;
              const canAfford = snapshot.shardsBank >= meta.costShards && !maxed;
              return (
                <div
                  key={kind}
                  className="ledger-row flex items-center justify-between gap-3 py-2.5 pl-1 pr-1"
                >
                  <div className="flex items-center gap-2.5">
                    <PowerUpIcon kind={kind} size={22} />
                    <div>
                      <div className="text-xs font-semibold text-[#ECE2D0]">{meta.name}</div>
                      <div className="text-[11px] text-[#A79A86]">
                        Extra charges: <span className="font-mono-tabular text-[#C8A35F]">+{extra}/3</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onUpgradeCharge(kind)}
                    className={`px-3 py-1.5 text-sm whitespace-nowrap ${
                      maxed
                        ? 'text-[#6FA292] italic cursor-default'
                        : canAfford
                        ? 'btn-primary cursor-pointer'
                        : 'text-[#7E7260] border border-[#A9824A]/15 cursor-not-allowed'
                    }`}
                  >
                    {maxed ? 'Full' : `+1 (${meta.costShards} shards)`}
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
            className="btn-primary px-6 py-2 text-base font-semibold cursor-pointer"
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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#100C09]/76 p-4">
      <div className="plate-panel animate-modal w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#ECE2D0]">
              Records
            </h2>
            <p className="text-xs text-[#A79A86] mt-1">
              <span className="font-mono-tabular text-[#C8A35F]">{unlocked.length}/{ACHIEVEMENTS.length}</span> entered. A hidden record is worth a shard.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close records"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-[#A79A86] hover:text-[#ECE2D0] cursor-pointer"
          >
            <span aria-hidden="true" className="text-lg leading-none">×</span>
          </button>
        </div>

        <div className="mt-4 flex flex-col max-h-[52vh] overflow-y-auto pr-1">
          {ACHIEVEMENTS.map((a) => {
            const isUnlocked = unlocked.includes(a.id);
            return (
              <div
                key={a.id}
                className={`ledger-row py-2.5 pl-3 pr-1 border-l-2 ${isUnlocked ? 'border-l-[#6FA292]' : 'border-l-transparent opacity-75'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      isUnlocked ? 'text-[#ECE2D0]' : 'text-[#9A8D76]'
                    }`}
                  >
                    {isUnlocked || !a.secret ? a.title : 'Unnamed record'}
                  </span>
                  {isUnlocked ? (
                    <span className="text-sm italic text-[#6FA292] shrink-0">entered</span>
                  ) : (
                    <span className="text-sm italic text-[#7E7260] shrink-0">not yet</span>
                  )}
                </div>
                <p className="text-xs mt-1 text-[#B8AB94]">
                  {isUnlocked ? a.description : a.hint}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-primary px-6 py-2 text-base font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
