import { CustomLoadout, PowerUpType } from './types';

export interface PersistentSave {
  bestScore: number;
  deepestSector: number;
  shardsBank: number;
  achievements: string[];
  loadout: CustomLoadout;
  muted: boolean;
}

const STORAGE_KEY = 'paradox_vault_save_v1';

export const DEFAULT_LOADOUT: CustomLoadout = {
  boon: 'twin_dash',
  sigil: 'brass',
  extraCharges: {
    phase: 0,
    echo: 0,
    chrono: 0,
    anchor: 0,
  },
};

export const DEFAULT_SAVE: PersistentSave = {
  bestScore: 0,
  deepestSector: 1,
  shardsBank: 4,
  achievements: [],
  loadout: {
    boon: DEFAULT_LOADOUT.boon,
    sigil: DEFAULT_LOADOUT.sigil,
    extraCharges: { ...DEFAULT_LOADOUT.extraCharges },
  },
  muted: false,
};

export function loadSave(): PersistentSave {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaultSave();
    const parsed = JSON.parse(raw) as Partial<PersistentSave>;
    const extra: Record<PowerUpType, number> = {
      phase: clampInt(parsed.loadout?.extraCharges?.phase, 0, 3),
      echo: clampInt(parsed.loadout?.extraCharges?.echo, 0, 3),
      chrono: clampInt(parsed.loadout?.extraCharges?.chrono, 0, 3),
      anchor: clampInt(parsed.loadout?.extraCharges?.anchor, 0, 3),
    };
    return {
      bestScore: typeof parsed.bestScore === 'number' ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      deepestSector:
        typeof parsed.deepestSector === 'number' ? Math.max(1, Math.floor(parsed.deepestSector)) : 1,
      shardsBank:
        typeof parsed.shardsBank === 'number' ? Math.max(0, Math.floor(parsed.shardsBank)) : 4,
      achievements: Array.isArray(parsed.achievements)
        ? parsed.achievements.filter((a): a is string => typeof a === 'string')
        : [],
      loadout: {
        boon: parsed.loadout?.boon ?? 'twin_dash',
        sigil: parsed.loadout?.sigil ?? 'brass',
        extraCharges: extra,
      },
      muted: Boolean(parsed.muted),
    };
  } catch {
    return cloneDefaultSave();
  }
}

export function persistSave(save: PersistentSave): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function cloneDefaultSave(): PersistentSave {
  return {
    ...DEFAULT_SAVE,
    achievements: [],
    loadout: {
      boon: DEFAULT_LOADOUT.boon,
      sigil: DEFAULT_LOADOUT.sigil,
      extraCharges: { ...DEFAULT_LOADOUT.extraCharges },
    },
  };
}

function clampInt(val: unknown, min: number, max: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return min;
  return Math.max(min, Math.min(max, Math.floor(val)));
}
