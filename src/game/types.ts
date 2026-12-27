export type GamePhase = 'title' | 'playing' | 'paused' | 'sector_clear' | 'gameover';

export type PowerUpType = 'phase' | 'echo' | 'chrono' | 'anchor';

export type BoonId = 'twin_dash' | 'long_phase' | 'wide_echo' | 'magnet_core';

export type SigilStyle = 'brass' | 'verdigris' | 'alabaster' | 'vermilion';

export type BiomeId = 'sierpinski' | 'koch' | 'golden';

export interface Vec2 {
  x: number;
  y: number;
}

export interface WallSegment {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
  kind: 'solid' | 'secret' | 'gate';
  broken: boolean;
  revealed: boolean; // Secret walls revealed by Echo Pulse or proximity
  openProgress: number; // 0 = closed, 1 = open (for gates)
  secretId?: string;
}

export interface MirrorNode {
  id: string;
  puzzleId: string;
  x: number;
  y: number;
  angle: number; // radians; surface normal direction offset
  targetAngle: number;
  stepAngle: number; // radians per rotate click (e.g. Math.PI / 8 or Math.PI / 4)
  length: number;
  lit: boolean;
  highlight: number;
}

export interface PrismPuzzle {
  id: string;
  emitter: Vec2;
  emitterDir: number; // radians
  receptor: Vec2;
  receptorRadius: number;
  mirrors: MirrorNode[];
  beamSegments: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  solved: boolean;
  solveTimer: number; // seconds elapsed since puzzle area first entered
  entered: boolean;
  roomCenter: Vec2;
}

export interface OrbSocketPuzzle {
  id: string;
  shape: 'triangle' | 'hex' | 'diamond';
  orbPos: Vec2;
  orbVel: Vec2;
  orbRadius: number;
  socketPos: Vec2;
  socketRadius: number;
  solved: boolean;
  lastPushDistance: number; // used for Orb Whisperer secret achievement
  wasPushed: boolean;
  roomCenter: Vec2;
}

export interface GravityWell {
  id: string;
  x: number;
  y: number;
  radius: number;
  strength: number; // positive = pull, negative = repel
  phase: number;
}

export interface PendulumHazard {
  id: string;
  pivotX: number;
  pivotY: number;
  length: number;
  bobRadius: number;
  maxAngle: number;
  baseAngle: number; // downward = PI/2
  speed: number;
  phase: number;
  currentAngle: number;
  bobX: number;
  bobY: number;
}

export interface BumperPrism {
  id: string;
  x: number;
  y: number;
  radius: number;
  rotation: number;
  sides: 3 | 4 | 6;
  flash: number;
}

export interface PickupItem {
  id: string;
  x: number;
  y: number;
  kind: 'shard' | PowerUpType;
  collected: boolean;
  bobPhase: number;
  isSecret?: boolean;
}

export interface SecretAlcove {
  id: string;
  col: number;
  row: number;
  center: Vec2;
  wallId: string;
  discovered: boolean;
  hasWarp: boolean;
}

export interface MazeCell {
  col: number;
  row: number;
  x: number;
  y: number;
  isPuzzleHall: boolean;
  isSecret: boolean;
  isSpawn: boolean;
  isExit: boolean;
  visited: boolean;
}

export interface FractalDecoration {
  x: number;
  y: number;
  size: number;
  rotation: number;
  depth: number;
  kind: BiomeId;
  alpha: number;
}

export interface EchoWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface MazeLevel {
  seed: number;
  seedCode: string;
  sector: number;
  biome: BiomeId;
  biomeName: string;
  cols: number;
  rows: number;
  cellSize: number;
  width: number;
  height: number;
  spawn: Vec2;
  exit: Vec2;
  exitRadius: number;
  exitOpen: boolean;
  walls: WallSegment[];
  cells: MazeCell[];
  prismPuzzles: PrismPuzzle[];
  orbPuzzles: OrbSocketPuzzle[];
  gravityWells: GravityWell[];
  pendulums: PendulumHazard[];
  bumpers: BumperPrism[];
  pickups: PickupItem[];
  secrets: SecretAlcove[];
  decorations: FractalDecoration[];
  warpTarget?: Vec2;
}

export interface CustomLoadout {
  boon: BoonId;
  sigil: SigilStyle;
  extraCharges: Record<PowerUpType, number>;
}

export interface PowerUpMeta {
  id: PowerUpType;
  name: string;
  key: string;
  effect: string;
  color: string;
  duration: number;
  costShards: number;
}

export const POWERUP_META: Record<PowerUpType, PowerUpMeta> = {
  phase: {
    id: 'phase',
    name: 'Phase Shift',
    key: '1',
    effect: 'Pass through walls & blades',
    color: '#8FB8A6',
    duration: 2.0,
    costShards: 3,
  },
  echo: {
    id: 'echo',
    name: 'Echo Pulse',
    key: '2',
    effect: 'Reveal secret walls & seal path',
    color: '#C8A35F',
    duration: 2.4,
    costShards: 2,
  },
  chrono: {
    id: 'chrono',
    name: 'Chrono Slow',
    key: '3',
    effect: 'Slow pendulums to 25% speed',
    color: '#97A08F',
    duration: 4.0,
    costShards: 3,
  },
  anchor: {
    id: 'anchor',
    name: 'Flux Anchor',
    key: '4',
    effect: 'Pull shards & nullify gravity',
    color: '#BE7A52',
    duration: 3.6,
    costShards: 2,
  },
};

export const BOON_META: Record<
  BoonId,
  { id: BoonId; name: string; benefit: string; tradeoff: string }
> = {
  twin_dash: {
    id: 'twin_dash',
    name: 'Twin Impulse',
    benefit: 'Two rapid dashes before cooldown',
    tradeoff: 'Slightly softer dash speed',
  },
  long_phase: {
    id: 'long_phase',
    name: 'Extended Veil',
    benefit: '+1.0s Phase Shift duration',
    tradeoff: 'Echo Pulse starts with 1 less charge',
  },
  wide_echo: {
    id: 'wide_echo',
    name: 'Harmonic Lens',
    benefit: '+55% Echo Pulse detection radius',
    tradeoff: 'Chrono Slow lasts 0.8s less',
  },
  magnet_core: {
    id: 'magnet_core',
    name: 'Attractor Core',
    benefit: 'Always pull nearby shards & orbs gently',
    tradeoff: '1 fewer max hull integrity pip',
  },
};

export const SIGIL_COLORS: Record<SigilStyle, { name: string; core: string; accent: string }> = {
  brass: { name: 'Antique Brass', core: '#C8A35F', accent: '#A9824A' },
  verdigris: { name: 'Verdigris', core: '#8FB8A6', accent: '#4F8A7D' },
  alabaster: { name: 'Alabaster', core: '#ECE2D0', accent: '#C2BEB5' },
  vermilion: { name: 'Vermilion', core: '#C97A5E', accent: '#B6533C' },
};

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  hint: string;
  secret: boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_fracture',
    title: 'First Fracture',
    description: 'Break through a hidden secret wall.',
    hint: 'Some seams are thinner than stone.',
    secret: true,
  },
  {
    id: 'echo_seeker',
    title: 'Echo Seeker',
    description: 'Reveal a hidden path with Echo Pulse before breaking it.',
    hint: 'Listen to the walls before you strike.',
    secret: true,
  },
  {
    id: 'ghost_euclid',
    title: 'Ghost of Euclid',
    description: 'Phase through 3 distinct wall segments in one Phase Shift.',
    hint: 'Cross three lines while untethered.',
    secret: true,
  },
  {
    id: 'prism_virtuoso',
    title: 'Prism Virtuoso',
    description: 'Align a laser mirror puzzle in under 8 seconds.',
    hint: 'Swift hands bend the beam.',
    secret: false,
  },
  {
    id: 'orb_whisperer',
    title: 'Orb Whisperer',
    description: 'Seat a puzzle orb from over 140px away on its final roll.',
    hint: 'Let momentum finish the lock.',
    secret: true,
  },
  {
    id: 'pinball_architect',
    title: 'Kinetic Ricochet',
    description: 'Chain 4 bumper prism bounces within 2.5 seconds.',
    hint: 'Four chimes without stopping.',
    secret: true,
  },
  {
    id: 'shadow_cartographer',
    title: 'Shadow Cartographer',
    description: 'Discover every secret alcove on a single sector.',
    hint: 'Leave no hidden chamber untouched.',
    secret: false,
  },
  {
    id: 'stillness_motion',
    title: 'Stillness in Motion',
    description: 'Pass close beneath a swinging pendulum during Chrono Slow.',
    hint: 'Brush past frozen brass.',
    secret: true,
  },
  {
    id: 'golden_flow',
    title: 'Golden Ratio',
    description: 'Clear a sector without taking any hazard damage.',
    hint: 'Exit unmarked by the vault.',
    secret: false,
  },
  {
    id: 'deep_recursion',
    title: 'Deep Recursion',
    description: 'Reach Sector III — Golden Spiral Sanctum.',
    hint: 'Descend three folds into the maze.',
    secret: false,
  },
];

export interface BiomePalette {
  name: string;
  bg: string;
  bgGrid: string;
  wallTop: string;
  wallEdge: string;
  wallStroke: string;
  fractalStroke: string;
  accent: string;
  accentSoft: string;
  hazard: string;
  secretHint: string;
  floorTile: string;
}

export const BIOME_PALETTES: Record<BiomeId, BiomePalette> = {
  sierpinski: {
    name: 'Sierpinski Atrium',
    bg: '#1C1611',
    bgGrid: 'rgba(169, 130, 74, 0.06)',
    wallTop: '#2A2119',
    wallEdge: '#1B1510',
    wallStroke: 'rgba(169, 130, 74, 0.62)',
    fractalStroke: 'rgba(184, 148, 84, 0.2)',
    accent: '#B89454',
    accentSoft: 'rgba(184, 148, 84, 0.18)',
    hazard: '#B6533C',
    secretHint: 'rgba(200, 163, 95, 0.65)',
    floorTile: 'rgba(255, 250, 238, 0.025)',
  },
  koch: {
    name: 'Koch Vault',
    bg: '#141714',
    bgGrid: 'rgba(79, 138, 125, 0.065)',
    wallTop: '#22291F',
    wallEdge: '#171B16',
    wallStroke: 'rgba(111, 162, 146, 0.6)',
    fractalStroke: 'rgba(111, 162, 146, 0.19)',
    accent: '#6FA292',
    accentSoft: 'rgba(111, 162, 146, 0.18)',
    hazard: '#BC5F45',
    secretHint: 'rgba(143, 184, 166, 0.65)',
    floorTile: 'rgba(210, 248, 244, 0.025)',
  },
  golden: {
    name: 'Golden Spiral Sanctum',
    bg: '#1A1410',
    bgGrid: 'rgba(200, 163, 95, 0.065)',
    wallTop: '#2E2418',
    wallEdge: '#201913',
    wallStroke: 'rgba(200, 163, 95, 0.62)',
    fractalStroke: 'rgba(200, 163, 95, 0.2)',
    accent: '#C8A35F',
    accentSoft: 'rgba(200, 163, 95, 0.2)',
    hazard: '#B6533C',
    secretHint: 'rgba(216, 184, 120, 0.65)',
    floorTile: 'rgba(255, 242, 216, 0.025)',
  },
};

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  dashCharges: number;
  maxDashCharges: number;
  dashCooldown: number;
  dashActiveTimer: number;
  squashX: number;
  squashY: number;
  hitFlash: number;
  inventory: Record<PowerUpType, number>;
  activeEffects: {
    phase: number;
    echo: number;
    chrono: number;
    anchor: number;
  };
  phasedWallIds: Set<string>;
  bumperChainTimes: number[];
  trail: Array<{ x: number; y: number; alpha: number; phase: boolean }>;
}

export interface HudSnapshot {
  phase: GamePhase;
  sector: number;
  biomeName: string;
  seedCode: string;
  score: number;
  bestScore: number;
  shardsBank: number;
  runShards: number;
  hp: number;
  maxHp: number;
  elapsed: number;
  puzzlesSolved: number;
  puzzlesTotal: number;
  secretsFound: number;
  secretsTotal: number;
  exitOpen: boolean;
  inventory: Record<PowerUpType, number>;
  activeEffects: {
    phase: number;
    echo: number;
    chrono: number;
    anchor: number;
  };
  dashCharges: number;
  maxDashCharges: number;
  dashCooldownPct: number;
  nearInteractLabel: string | null;
  muted: boolean;
  damageTakenRun: number;
  achievementsUnlocked: string[];
  recentToast: { title: string; subtitle: string; kind: 'achievement' | 'secret' | 'puzzle' } | null;
  customLoadout: CustomLoadout;
  deepestSector: number;
}
