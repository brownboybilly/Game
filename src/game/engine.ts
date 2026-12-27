import { generateMazeLevel, PLAYER_RADIUS } from './generator';
import {
  canTriggerBumperChain,
  computeGravityForce,
  damp,
  resolveCircleWallCollision,
  solvePrismBeam,
  updatePendulum,
} from './physics';
import { randomSeed, codeToSeed } from './rng';
import { SoundEngine } from './audio';
import { loadSave, persistSave, PersistentSave } from './storage';
import { FloatingCallout, Particle, renderFrame } from './renderer';
import {
  ACHIEVEMENTS,
  BoonId,
  EchoWave,
  GamePhase,
  HudSnapshot,
  MazeLevel,
  PlayerState,
  POWERUP_META,
  PowerUpType,
  SigilStyle,
} from './types';

const PARTICLE_POOL_SIZE = 160;
const CALLOUT_POOL_SIZE = 20;

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: (snap: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp: number = 0;
  private worldTime: number = 0;
  private hitstopTimer: number = 0;
  private trauma: number = 0;

  private save: PersistentSave;
  private sound: SoundEngine;
  private phase: GamePhase = 'title';
  private level: MazeLevel;
  private player: PlayerState;

  private cameraX: number = 0;
  private cameraY: number = 0;
  private zoom: number = 1;
  private viewW: number = 1280;
  private viewH: number = 720;

  private score: number = 0;
  private runShards: number = 0;
  private elapsed: number = 0;
  private damageTakenRun: number = 0;
  private echoWaves: EchoWave[] = [];
  private nearMirrorId: string | null = null;
  private nearInteractLabel: string | null = null;

  private toast: HudSnapshot['recentToast'] = null;
  private toastTimer: number = 0;
  private lastSnapshotEmit: number = 0;

  private keysHeld = new Set<string>();
  private dragPointerId: number | null = null;
  private dragScreenX: number = 0;
  private dragScreenY: number = 0;
  private resizeObserver: ResizeObserver | null = null;

  private particles: Particle[] = [];
  private particleCursor: number = 0;
  private callouts: FloatingCallout[] = [];
  private calloutCursor: number = 0;

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.onSnapshot = onSnapshot;

    this.save = loadSave();
    this.sound = new SoundEngine(this.save.muted);

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        life: 0,
        maxLife: 1,
        color: '#E4C57E',
        shape: 'dot',
      });
    }
    for (let i = 0; i < CALLOUT_POOL_SIZE; i++) {
      this.callouts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -32,
        text: '',
        color: '#F2ECE1',
        life: 0,
        maxLife: 1,
      });
    }

    this.level = generateMazeLevel(randomSeed(), 1);
    for (const pp of this.level.prismPuzzles) {
      solvePrismBeam(pp, this.level.walls);
    }
    this.player = this.createPlayer(this.level.spawn.x, this.level.spawn.y);
    this.cameraX = this.level.width * 0.5;
    this.cameraY = this.level.height * 0.5;

    this.bindEvents();
    this.updateCanvasSize();
    this.syncBodyState();
    this.emitSnapshot(true);

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private createPlayer(x: number, y: number): PlayerState {
    const boon = this.save.loadout.boon;
    const maxHp = boon === 'magnet_core' ? 3 : 4;
    const maxDashCharges = boon === 'twin_dash' ? 2 : 1;
    const extra = this.save.loadout.extraCharges;
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      radius: PLAYER_RADIUS,
      angle: 0,
      hp: maxHp,
      maxHp,
      invulnTimer: 0,
      dashCharges: maxDashCharges,
      maxDashCharges,
      dashCooldown: 0,
      dashActiveTimer: 0,
      squashX: 1,
      squashY: 1,
      hitFlash: 0,
      inventory: {
        phase: 1 + extra.phase,
        echo: Math.max(0, (boon === 'long_phase' ? 1 : 2) + extra.echo),
        chrono: 1 + extra.chrono,
        anchor: 1 + extra.anchor,
      },
      activeEffects: {
        phase: 0,
        echo: 0,
        chrono: 0,
        anchor: 0,
      },
      phasedWallIds: new Set<string>(),
      bumperChainTimes: [],
      trail: [],
    };
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    this.sound.unlock();

    if (e.repeat) return;

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startNewRun();
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'playing') {
        this.setPaused(true);
      } else if (this.phase === 'paused') {
        this.setPaused(false);
      }
      return;
    }

    if (this.phase !== 'playing') return;

    this.keysHeld.add(code);

    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
      this.triggerDash();
    } else if (code === 'Digit1') {
      this.usePowerUp('phase');
    } else if (code === 'Digit2' || code === 'KeyQ') {
      this.usePowerUp('echo');
    } else if (code === 'Digit3') {
      this.usePowerUp('chrono');
    } else if (code === 'Digit4') {
      this.usePowerUp('anchor');
    } else if (code === 'KeyE') {
      this.interactNearby();
    } else if (code === 'KeyR') {
      this.restartSector();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private clearInputs(): void {
    this.keysHeld.clear();
    if (this.dragPointerId !== null && this.canvas.hasPointerCapture?.(this.dragPointerId)) {
      try {
        this.canvas.releasePointerCapture(this.dragPointerId);
      } catch {
        // Ignore if already released
      }
    }
    this.dragPointerId = null;
  }

  private screenToWorld(sx: number, sy: number): { x: number; y: number } {
    return {
      x: (sx - this.viewW * 0.5) / this.zoom + this.cameraX,
      y: (sy - this.viewH * 0.5) / this.zoom + this.cameraY,
    };
  }

  private handleBlur = () => {
    this.clearInputs();
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  private handleCanvasPointerDown = (e: PointerEvent) => {
    if (this.phase !== 'playing') return;
    e.preventDefault();
    this.sound.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const { x: wx, y: wy } = this.screenToWorld(sx, sy);

    // Allow tapping/clicking directly on an unsolved mirror node to rotate it!
    for (const pp of this.level.prismPuzzles) {
      if (pp.solved) continue;
      for (const m of pp.mirrors) {
        if (Math.hypot(m.x - wx, m.y - wy) <= 46) {
          this.rotateMirror(pp, m.id);
          return;
        }
      }
    }

    // Begin touch/mouse drag steering for the player core
    this.dragPointerId = e.pointerId;
    this.dragScreenX = sx;
    this.dragScreenY = sy;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore environments without pointer capture support
    }
  };

  private handleCanvasPointerMove = (e: PointerEvent) => {
    if (this.dragPointerId !== e.pointerId) return;
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    this.dragScreenX = e.clientX - rect.left;
    this.dragScreenY = e.clientY - rect.top;
  };

  private handleCanvasPointerUp = (e: PointerEvent) => {
    if (this.dragPointerId !== e.pointerId) return;
    try {
      if (this.canvas.hasPointerCapture?.(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    this.dragPointerId = null;
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.addEventListener('pointerdown', this.handleCanvasPointerDown, { passive: false });
    this.canvas.addEventListener('pointermove', this.handleCanvasPointerMove, { passive: false });
    this.canvas.addEventListener('pointerup', this.handleCanvasPointerUp);
    this.canvas.addEventListener('pointercancel', this.handleCanvasPointerUp);

    this.resizeObserver = new ResizeObserver(() => this.updateCanvasSize());
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.handleCanvasPointerDown);
    this.canvas.removeEventListener('pointermove', this.handleCanvasPointerMove);
    this.canvas.removeEventListener('pointerup', this.handleCanvasPointerUp);
    this.canvas.removeEventListener('pointercancel', this.handleCanvasPointerUp);
  }

  private updateCanvasSize(): void {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(240, h);
    this.canvas.width = Math.floor(this.viewW * dpr);
    this.canvas.height = Math.floor(this.viewH * dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Responsive zoom so hallways stay readable on both desktop & mobile
    this.zoom = Math.max(0.76, Math.min(1.06, Math.min(this.viewW / 980, this.viewH / 640)));
  }

  private syncBodyState(): void {
    if (typeof document !== 'undefined') {
      document.body.dataset.state =
        this.phase === 'sector_clear' ? 'gameover' : this.phase;
    }
  }

  public startNewRun(customSeedCode?: string): void {
    this.sound.unlock();
    const seed = customSeedCode ? codeToSeed(customSeedCode) : randomSeed();
    this.score = 0;
    this.runShards = 0;
    this.elapsed = 0;
    this.damageTakenRun = 0;
    this.loadSector(seed, 1, true);
    this.phase = 'playing';
    this.clearInputs();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public startNextSector(): void {
    this.sound.unlock();
    const nextSector = this.level.sector + 1;
    this.loadSector(randomSeed(), nextSector, false);
    if (nextSector >= 3) {
      this.unlockAchievement('deep_recursion');
    }
    if (nextSector > this.save.deepestSector) {
      this.save.deepestSector = nextSector;
      persistSave(this.save);
    }
    this.phase = 'playing';
    this.clearInputs();
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public restartSector(): void {
    this.sound.unlock();
    this.loadSector(this.level.seed, this.level.sector, this.level.sector === 1);
    this.phase = 'playing';
    this.clearInputs();
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public newSeedSameSector(): void {
    this.sound.unlock();
    this.loadSector(randomSeed(), this.level.sector, false);
    this.phase = 'playing';
    this.clearInputs();
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.clearInputs();
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public setPaused(paused: boolean): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.phase = paused ? 'paused' : 'playing';
    this.clearInputs();
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public toggleMute(): void {
    this.save.muted = !this.save.muted;
    this.sound.setMuted(this.save.muted);
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public setBoon(boon: BoonId): void {
    this.save.loadout.boon = boon;
    persistSave(this.save);
    if (this.phase === 'title') {
      this.player = this.createPlayer(this.level.spawn.x, this.level.spawn.y);
    }
    this.emitSnapshot(true);
  }

  public setSigil(sigil: SigilStyle): void {
    this.save.loadout.sigil = sigil;
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public upgradeExtraCharge(kind: PowerUpType): boolean {
    const cur = this.save.loadout.extraCharges[kind];
    const cost = POWERUP_META[kind].costShards;
    if (cur >= 3 || this.save.shardsBank < cost) return false;
    this.save.shardsBank -= cost;
    this.save.loadout.extraCharges[kind] = cur + 1;
    persistSave(this.save);
    this.sound.playPickup(false);
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.player.inventory[kind] += 1;
    }
    this.emitSnapshot(true);
    return true;
  }

  private loadSector(seed: number, sector: number, resetScore: boolean): void {
    this.level = generateMazeLevel(seed, sector);
    for (const pp of this.level.prismPuzzles) {
      solvePrismBeam(pp, this.level.walls);
    }
    const prevInv = this.player?.inventory;
    const prevHp = this.player?.hp;
    this.player = this.createPlayer(this.level.spawn.x, this.level.spawn.y);
    if (!resetScore && prevInv) {
      // Carry forward unused charges + slight top-up between sectors
      this.player.inventory.phase = Math.max(this.player.inventory.phase, prevInv.phase);
      this.player.inventory.echo = Math.max(this.player.inventory.echo, prevInv.echo + 1);
      this.player.inventory.chrono = Math.max(this.player.inventory.chrono, prevInv.chrono);
      this.player.inventory.anchor = Math.max(this.player.inventory.anchor, prevInv.anchor);
      this.player.hp = Math.min(this.player.maxHp, Math.max(2, prevHp));
    }
    if (resetScore) {
      this.score = 0;
      this.runShards = 0;
      this.elapsed = 0;
      this.damageTakenRun = 0;
    } else {
      this.damageTakenRun = 0;
    }
    this.echoWaves = [];
    const halfViewW = (this.viewW * 0.5) / this.zoom;
    const halfViewH = (this.viewH * 0.5) / this.zoom;
    const pad = 48;
    this.cameraX =
      this.level.width + pad * 2 <= halfViewW * 2
        ? this.level.width * 0.5
        : Math.max(halfViewW - pad, Math.min(this.level.width - halfViewW + pad, this.player.x));
    this.cameraY =
      this.level.height + pad * 2 <= halfViewH * 2
        ? this.level.height * 0.5
        : Math.max(halfViewH - pad, Math.min(this.level.height - halfViewH + pad, this.player.y));
    this.trauma = 0;
    this.hitstopTimer = 0;
  }

  public usePowerUp(kind: PowerUpType): void {
    if (this.phase !== 'playing') return;
    if (this.player.inventory[kind] <= 0) return;

    this.sound.unlock();
    this.player.inventory[kind] -= 1;
    const meta = POWERUP_META[kind];
    const boon = this.save.loadout.boon;

    if (kind === 'phase') {
      const dur = meta.duration + (boon === 'long_phase' ? 1.0 : 0);
      this.player.activeEffects.phase = dur;
      this.player.phasedWallIds.clear();
      this.sound.playPhaseShift();
      this.spawnBurst(this.player.x, this.player.y, '#7DD3C8', 14, 'diamond');
      this.spawnCallout(this.player.x, this.player.y - 24, 'PHASE SHIFT', '#7DD3C8');
    } else if (kind === 'echo') {
      const maxR = 390 * (boon === 'wide_echo' ? 1.55 : 1);
      this.echoWaves.push({ x: this.player.x, y: this.player.y, radius: 18, maxRadius: maxR, alpha: 0.95 });
      this.player.activeEffects.echo = 3.2;
      this.sound.playEchoPulse();
      this.spawnCallout(this.player.x, this.player.y - 24, 'ECHO PULSE', '#E4C57E');
    } else if (kind === 'chrono') {
      const dur = Math.max(2.0, meta.duration - (boon === 'wide_echo' ? 0.8 : 0));
      this.player.activeEffects.chrono = dur;
      this.sound.playPhaseShift();
      this.spawnBurst(this.player.x, this.player.y, '#9AB8E8', 16, 'ring');
      this.spawnCallout(this.player.x, this.player.y - 24, 'CHRONO SLOW', '#9AB8E8');
    } else if (kind === 'anchor') {
      this.player.activeEffects.anchor = meta.duration;
      this.sound.playPickup(false);
      this.spawnBurst(this.player.x, this.player.y, '#D98E67', 14, 'dot');
      this.spawnCallout(this.player.x, this.player.y - 24, 'FLUX ANCHOR', '#D98E67');
    }
    this.emitSnapshot(true);
  }

  public triggerDash(): void {
    if (this.phase !== 'playing') return;
    if (this.player.dashCharges <= 0) return;

    let dx = 0;
    let dy = 0;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) dy -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) dy += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) dx -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) dx += 1;

    if (dx === 0 && dy === 0) {
      dx = Math.cos(this.player.angle);
      dy = Math.sin(this.player.angle);
    }
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;

    const dashSpeed = this.save.loadout.boon === 'twin_dash' ? 540 : 610;
    this.player.vx = dx * dashSpeed;
    this.player.vy = dy * dashSpeed;
    this.player.angle = Math.atan2(dy, dx);
    this.player.dashCharges -= 1;
    this.player.dashCooldown = this.save.loadout.boon === 'twin_dash' ? 0.95 : 1.05;
    this.player.dashActiveTimer = 0.24;
    this.player.squashX = 1.28;
    this.player.squashY = 0.78;
    this.trauma = Math.min(1, this.trauma + 0.14);
    this.sound.playDash();
    this.spawnBurst(this.player.x, this.player.y, '#E4C57E', 10, 'diamond');
    this.emitSnapshot(true);
  }

  private interactNearby(): void {
    for (const pp of this.level.prismPuzzles) {
      if (pp.solved) continue;
      for (const m of pp.mirrors) {
        if (Math.hypot(m.x - this.player.x, m.y - this.player.y) <= 78) {
          this.rotateMirror(pp, m.id);
          return;
        }
      }
    }
  }

  private rotateMirror(puzzle: MazeLevel['prismPuzzles'][number], mirrorId: string): void {
    const mirror = puzzle.mirrors.find((m) => m.id === mirrorId);
    if (!mirror) return;
    mirror.angle += mirror.stepAngle;
    this.sound.playRotateMirror();
    this.spawnBurst(mirror.x, mirror.y, '#E4C57E', 7, 'dot');
    const solvedNow = solvePrismBeam(puzzle, this.level.walls);
    if (solvedNow && !puzzle.solved) {
      puzzle.solved = true;
      this.score += 300;
      this.trauma = Math.min(1, this.trauma + 0.3);
      this.hitstopTimer = 0.045;
      this.sound.playPuzzleSolved();
      this.spawnBurst(puzzle.receptor.x, puzzle.receptor.y, '#59C2B5', 22, 'diamond');
      this.spawnCallout(puzzle.receptor.x, puzzle.receptor.y - 26, 'PRISM ALIGNED +300', '#59C2B5');
      if (puzzle.solveTimer <= 8.0) {
        this.unlockAchievement('prism_virtuoso');
      }
      this.checkExitUnlock();
    }
    this.emitSnapshot(true);
  }

  private checkExitUnlock(): void {
    const allPrism = this.level.prismPuzzles.every((p) => p.solved);
    const allOrb = this.level.orbPuzzles.every((o) => o.solved);
    if (allPrism && allOrb && !this.level.exitOpen) {
      this.level.exitOpen = true;
      this.spawnCallout(this.player.x, this.player.y - 44, 'EXIT GATE OPENED', '#59C2B5');
      this.toast = {
        title: 'Vault Seal Broken',
        subtitle: 'Reach the glowing Exit portal to descend.',
        kind: 'puzzle',
      };
      this.toastTimer = 3.2;
    }
  }

  private unlockAchievement(id: string): void {
    if (this.save.achievements.includes(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    this.save.achievements.push(id);
    this.score += 200;
    this.save.shardsBank += 1;
    persistSave(this.save);
    this.sound.playAchievement();
    this.toast = {
      title: def.title,
      subtitle: def.description,
      kind: 'achievement',
    };
    this.toastTimer = 4.2;
    this.emitSnapshot(true);
  }

  private spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    shape: Particle['shape']
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 190;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * spd;
      p.vy = Math.sin(a) * spd;
      p.size = 2.5 + Math.random() * 4;
      p.maxLife = 0.35 + Math.random() * 0.4;
      p.life = p.maxLife;
      p.color = color;
      p.shape = shape;
    }
  }

  private spawnCallout(x: number, y: number, text: string, color: string): void {
    const c = this.callouts[this.calloutCursor];
    this.calloutCursor = (this.calloutCursor + 1) % CALLOUT_POOL_SIZE;
    c.active = true;
    c.x = x;
    c.y = y;
    c.vy = -34;
    c.text = text;
    c.color = color;
    c.maxLife = 1.15;
    c.life = c.maxLife;
  }

  private loop = (timestamp: number) => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.worldTime += dt;
    this.updateVisuals(dt);

    if (this.phase === 'title') {
      // Gentle orbit kept comfortably inside maze bounds so edges never show empty void
      const halfSpanX = Math.max(0, this.level.width * 0.5 - (this.viewW * 0.5) / this.zoom);
      const halfSpanY = Math.max(0, this.level.height * 0.5 - (this.viewH * 0.5) / this.zoom);
      this.cameraX = this.level.width * 0.5 + Math.cos(this.worldTime * 0.14) * Math.min(halfSpanX * 0.7, 90);
      this.cameraY = this.level.height * 0.5 + Math.sin(this.worldTime * 0.11) * Math.min(halfSpanY * 0.7, 65);
      for (const pend of this.level.pendulums) {
        updatePendulum(pend, dt);
      }
    } else if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.stepSimulation(dt);
      }
    }

    const shakeMag = this.trauma * this.trauma * 12;
    const shakeX = (Math.random() * 2 - 1) * shakeMag;
    const shakeY = (Math.random() * 2 - 1) * shakeMag;

    renderFrame(this.ctx, this.viewW, this.viewH, {
      level: this.level,
      player: this.player,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      zoom: this.zoom,
      shakeX,
      shakeY,
      time: this.worldTime,
      echoWaves: this.echoWaves,
      particles: this.particles,
      callouts: this.callouts,
      sigil: this.save.loadout.sigil,
      isTitle: this.phase === 'title',
      nearMirrorId: this.nearMirrorId,
      echoGuideActive: this.player.activeEffects.echo > 0,
      dragTarget:
        this.dragPointerId !== null && this.phase === 'playing'
          ? this.screenToWorld(this.dragScreenX, this.dragScreenY)
          : null,
    });

    // Throttled snapshot sync (~6 Hz during active play)
    if (timestamp - this.lastSnapshotEmit > 160 && this.phase === 'playing') {
      this.emitSnapshot(false);
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateVisuals(dt: number): void {
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.emitSnapshot(true);
      }
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-3.5 * dt);
      p.vy *= Math.exp(-3.5 * dt);
    }
    for (const c of this.callouts) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
        continue;
      }
      c.y += c.vy * dt;
    }
    for (const b of this.level.bumpers) {
      b.flash = Math.max(0, b.flash - dt * 3.8);
    }
    this.player.hitFlash = Math.max(0, this.player.hitFlash - dt * 5);
    this.player.squashX = damp(this.player.squashX, 1, 14, dt);
    this.player.squashY = damp(this.player.squashY, 1, 14, dt);
  }

  private stepSimulation(dt: number): void {
    const p = this.player;
    this.elapsed += dt;

    // Effect timers
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.dashActiveTimer = Math.max(0, p.dashActiveTimer - dt);
    p.activeEffects.phase = Math.max(0, p.activeEffects.phase - dt);
    p.activeEffects.echo = Math.max(0, p.activeEffects.echo - dt);
    p.activeEffects.chrono = Math.max(0, p.activeEffects.chrono - dt);
    p.activeEffects.anchor = Math.max(0, p.activeEffects.anchor - dt);

    if (p.dashCharges < p.maxDashCharges) {
      p.dashCooldown -= dt;
      if (p.dashCooldown <= 0) {
        p.dashCharges += 1;
        p.dashCooldown = this.save.loadout.boon === 'twin_dash' ? 0.95 : 1.05;
      }
    }

    // Player acceleration from held WASD / Arrows OR active touch/mouse drag
    let ix = 0;
    let iy = 0;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) iy -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) iy += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) ix -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) ix += 1;
    let mag = Math.hypot(ix, iy);
    if (mag > 0) {
      ix /= mag;
      iy /= mag;
      p.angle = Math.atan2(iy, ix);
    } else if (this.dragPointerId !== null) {
      const target = this.screenToWorld(this.dragScreenX, this.dragScreenY);
      const dx = target.x - p.x;
      const dy = target.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        const gain = Math.min(1, dist / 64);
        ix = (dx / dist) * gain;
        iy = (dy / dist) * gain;
        mag = gain;
        p.angle = Math.atan2(dy, dx);
      }
    }

    const accel = p.dashActiveTimer > 0 ? 480 : 1280;
    p.vx += ix * accel * dt;
    p.vy += iy * accel * dt;

    // Gravity wells (suppressed during Flux Anchor!)
    if (p.activeEffects.anchor <= 0) {
      const gf = computeGravityForce(p.x, p.y, this.level.gravityWells);
      p.vx += gf.x * dt;
      p.vy += gf.y * dt;
    }

    // Friction damping
    const drag = p.dashActiveTimer > 0 ? 2.4 : 5.4;
    const factor = Math.exp(-drag * dt);
    p.vx *= factor;
    p.vy *= factor;

    const maxSpeed = p.dashActiveTimer > 0 ? 640 : 320;
    const spd = Math.hypot(p.vx, p.vy);
    if (spd > maxSpeed) {
      p.vx = (p.vx / spd) * maxSpeed;
      p.vy = (p.vy / spd) * maxSpeed;
    }

    // Integrate position
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Keep player inside outer world bounds even during Phase Shift
    const pad = p.radius + 7;
    p.x = Math.max(pad, Math.min(this.level.width - pad, p.x));
    p.y = Math.max(pad, Math.min(this.level.height - pad, p.y));

    // Wall collisions & secret wall breaking
    const isPhasing = p.activeEffects.phase > 0;
    for (const w of this.level.walls) {
      if (w.broken) continue;
      const isOuter = w.id.startsWith('border_');
      if (w.kind === 'secret') {
        const hitCheck = resolveCircleWallCollision(
          { x: p.x, y: p.y, vx: 0, vy: 0, radius: p.radius + 1 },
          w,
          0
        );
        if (hitCheck.hit) {
          if (p.dashActiveTimer > 0 || isPhasing) {
            // Shatter the hidden secret wall!
            w.broken = true;
            const wasRevealed = w.revealed;
            w.revealed = true;
            this.hitstopTimer = 0.04;
            this.trauma = Math.min(1, this.trauma + 0.32);
            this.sound.playSecretBreak();
            this.spawnBurst((w.x1 + w.x2) * 0.5, (w.y1 + w.y2) * 0.5, '#E4C57E', 24, 'diamond');
            this.spawnCallout((w.x1 + w.x2) * 0.5, (w.y1 + w.y2) * 0.5 - 12, 'SECRET PASSAGE', '#E4C57E');
            this.unlockAchievement('first_fracture');
            if (wasRevealed) {
              this.unlockAchievement('echo_seeker');
            }
            continue;
          }
        }
      }

      if (isPhasing && !isOuter) {
        // Track distinct walls crossed while phasing for Ghost of Euclid achievement
        const testHit = resolveCircleWallCollision(
          { x: p.x, y: p.y, vx: 0, vy: 0, radius: p.radius * 0.6 },
          w,
          0
        );
        if (testHit.hit) {
          p.phasedWallIds.add(w.id);
          if (p.phasedWallIds.size >= 3) {
            this.unlockAchievement('ghost_euclid');
          }
        }
        continue;
      }

      const hit = resolveCircleWallCollision(p, w, 0.44);
      if (hit.hit && hit.penetration > 0.3) {
        const impact = Math.min(1, Math.hypot(p.vx, p.vy) / 280);
        if (impact > 0.25) {
          p.squashX = 0.84;
          p.squashY = 1.18;
          this.sound.playWallBump(impact);
          this.spawnBurst(hit.cx, hit.cy, '#E4C57E', 4, 'dot');
        }
      }
    }

    // Track visited cell & secret alcove discovery
    const col = Math.floor(p.x / this.level.cellSize);
    const row = Math.floor(p.y / this.level.cellSize);
    const cell = this.level.cells.find((c) => c.col === col && c.row === row);
    if (cell) cell.visited = true;

    for (const sec of this.level.secrets) {
      if (!sec.discovered && Math.hypot(p.x - sec.center.x, p.y - sec.center.y) < 72) {
        sec.discovered = true;
        this.score += 180;
        this.sound.playPickup(false);
        this.spawnBurst(sec.center.x, sec.center.y, '#59C2B5', 18, 'diamond');
        this.spawnCallout(sec.center.x, sec.center.y - 24, 'ALCOVE DISCOVERED +180', '#59C2B5');
        const allFound = this.level.secrets.every((s) => s.discovered);
        if (allFound) {
          this.unlockAchievement('shadow_cartographer');
        }
      }
      // Secret Warp pad
      if (sec.hasWarp && sec.discovered && this.level.warpTarget) {
        if (Math.hypot(p.x - sec.center.x, p.y - (sec.center.y + 58)) < 22) {
          p.x = this.level.warpTarget.x;
          p.y = this.level.warpTarget.y;
          p.vx = 0;
          p.vy = 0;
          this.sound.playPhaseShift();
          this.spawnBurst(p.x, p.y, '#E4C57E', 22, 'ring');
          this.spawnCallout(p.x, p.y - 28, 'WARP SHORTCUT', '#E4C57E');
        }
      }
    }

    // Prism puzzle timer & mirror proximity prompt
    this.nearMirrorId = null;
    this.nearInteractLabel = null;
    for (const pp of this.level.prismPuzzles) {
      if (pp.solved) continue;
      if (Math.hypot(p.x - pp.roomCenter.x, p.y - pp.roomCenter.y) < 220) {
        pp.entered = true;
      }
      if (pp.entered) {
        pp.solveTimer += dt;
      }
      for (const m of pp.mirrors) {
        if (Math.hypot(m.x - p.x, m.y - p.y) <= 78) {
          this.nearMirrorId = m.id;
          this.nearInteractLabel = 'Rotate Mirror [E]';
          break;
        }
      }
    }

    // Kinetic Bumper Prisms
    for (const b of this.level.bumpers) {
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const dist = Math.hypot(dx, dy);
      const minD = p.radius + b.radius;
      if (dist < minD && dist > 0.01) {
        const nx = dx / dist;
        const ny = dy / dist;
        p.x = b.x + nx * minD;
        p.y = b.y + ny * minD;
        const boost = Math.max(360, Math.hypot(p.vx, p.vy) * 1.18);
        p.vx = nx * boost;
        p.vy = ny * boost;
        b.flash = 1;
        p.squashX = 1.24;
        p.squashY = 0.8;
        this.trauma = Math.min(1, this.trauma + 0.16);
        this.score += 25;
        p.bumperChainTimes.push(this.worldTime);
        p.bumperChainTimes = p.bumperChainTimes.filter((t) => this.worldTime - t <= 2.5);
        this.sound.playBumper(p.bumperChainTimes.length);
        this.spawnBurst(b.x + nx * b.radius, b.y + ny * b.radius, '#E4C57E', 10, 'diamond');
        if (canTriggerBumperChain(p.bumperChainTimes, this.worldTime, 2.5)) {
          this.unlockAchievement('pinball_architect');
        }
      }
    }

    // Swinging Pendulum Hazards (time scaled by Chrono Slow!)
    const hazardTimeScale = p.activeEffects.chrono > 0 ? 0.25 : 1.0;
    for (const pend of this.level.pendulums) {
      updatePendulum(pend, dt * hazardTimeScale);
      const dist = Math.hypot(p.x - pend.bobX, p.y - pend.bobY);
      if (dist < pend.bobRadius + p.radius + 26 && p.activeEffects.chrono > 0) {
        this.unlockAchievement('stillness_motion');
      }
      if (dist < pend.bobRadius + p.radius - 2 && !isPhasing && p.invulnTimer <= 0) {
        const nx = (p.x - pend.bobX) / (dist || 1);
        const ny = (p.y - pend.bobY) / (dist || 1);
        p.vx = nx * 360;
        p.vy = ny * 360;
        this.applyDamage(1);
      }
    }

    // Orb Socket Puzzles (movable physics spheres!)
    for (const op of this.level.orbPuzzles) {
      if (op.solved) continue;
      // Player-orb momentum push
      const dx = op.orbPos.x - p.x;
      const dy = op.orbPos.y - p.y;
      const dist = Math.hypot(dx, dy);
      const minD = op.orbRadius + p.radius;
      if (dist < minD && dist > 0.01) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minD - dist;
        op.orbPos.x += nx * overlap * 0.65;
        op.orbPos.y += ny * overlap * 0.65;
        p.x -= nx * overlap * 0.35;
        p.y -= ny * overlap * 0.35;
        const pushSpeed = Math.max(120, Math.hypot(p.vx, p.vy) * 1.15);
        op.orbVel.x = nx * pushSpeed;
        op.orbVel.y = ny * pushSpeed;
        op.wasPushed = true;
        op.lastPushDistance = Math.hypot(
          op.socketPos.x - op.orbPos.x,
          op.socketPos.y - op.orbPos.y
        );
        this.sound.playWallBump(0.45);
      }

      // Gentle pull when Flux Anchor or Magnet Core is active
      const pullRadius = p.activeEffects.anchor > 0 ? 185 : this.save.loadout.boon === 'magnet_core' ? 110 : 0;
      if (pullRadius > 0 && dist < pullRadius && dist > 12) {
        const f = p.activeEffects.anchor > 0 ? 220 : 85;
        op.orbVel.x -= (dx / dist) * f * dt;
        op.orbVel.y -= (dy / dist) * f * dt;
      }

      // Integrate orb motion & damping
      op.orbPos.x += op.orbVel.x * dt;
      op.orbPos.y += op.orbVel.y * dt;
      const orbDrag = Math.exp(-2.8 * dt);
      op.orbVel.x *= orbDrag;
      op.orbVel.y *= orbDrag;

      // Orb bounces off solid walls cleanly
      for (const w of this.level.walls) {
        if (w.broken) continue;
        const dummy = {
          x: op.orbPos.x,
          y: op.orbPos.y,
          vx: op.orbVel.x,
          vy: op.orbVel.y,
          radius: op.orbRadius,
        };
        const hit = resolveCircleWallCollision(dummy, w, 0.72);
        if (hit.hit) {
          op.orbPos.x = dummy.x;
          op.orbPos.y = dummy.y;
          op.orbVel.x = dummy.vx;
          op.orbVel.y = dummy.vy;
        }
      }

      // Check socket lock
      const sockDist = Math.hypot(
        op.orbPos.x - op.socketPos.x,
        op.orbPos.y - op.socketPos.y
      );
      if (sockDist < op.socketRadius * 0.92) {
        op.solved = true;
        op.orbPos.x = op.socketPos.x;
        op.orbPos.y = op.socketPos.y;
        op.orbVel.x = 0;
        op.orbVel.y = 0;
        this.score += 250;
        this.hitstopTimer = 0.04;
        this.trauma = Math.min(1, this.trauma + 0.25);
        this.sound.playPuzzleSolved();
        this.spawnBurst(op.socketPos.x, op.socketPos.y, '#59C2B5', 20, 'diamond');
        this.spawnCallout(op.socketPos.x, op.socketPos.y - 26, 'SEAL LOCKED +250', '#59C2B5');
        if (op.wasPushed && op.lastPushDistance >= 140) {
          this.unlockAchievement('orb_whisperer');
        }
        this.checkExitUnlock();
        this.emitSnapshot(true);
      }
    }

    // Pickups (with magnetic pull for Magnet Core or Flux Anchor!)
    const itemMagnet = p.activeEffects.anchor > 0 ? 220 : this.save.loadout.boon === 'magnet_core' ? 95 : 0;
    for (const item of this.level.pickups) {
      if (item.collected) continue;
      const dx = p.x - item.x;
      const dy = p.y - item.y;
      const dist = Math.hypot(dx, dy);
      if (itemMagnet > 0 && dist < itemMagnet && dist > 1) {
        const pullSpd = p.activeEffects.anchor > 0 ? 340 : 160;
        item.x += (dx / dist) * pullSpd * dt;
        item.y += (dy / dist) * pullSpd * dt;
      }
      if (dist < p.radius + 16) {
        item.collected = true;
        if (item.kind === 'shard') {
          this.score += 75;
          this.runShards += 1;
          this.save.shardsBank += 1;
          persistSave(this.save);
          this.sound.playPickup(true);
          this.spawnBurst(item.x, item.y, '#E4C57E', 10, 'diamond');
          this.spawnCallout(item.x, item.y - 16, '+1 SHARD', '#E4C57E');
        } else {
          p.inventory[item.kind] += 1;
          this.score += 100;
          this.sound.playPickup(false);
          this.spawnBurst(item.x, item.y, POWERUP_META[item.kind].color, 12, 'diamond');
          this.spawnCallout(item.x, item.y - 16, `+1 ${POWERUP_META[item.kind].name.toUpperCase()}`, POWERUP_META[item.kind].color);
        }
        this.emitSnapshot(true);
      }
    }

    // Echo Pulse rings reveal secret walls as they pass over them
    for (let i = this.echoWaves.length - 1; i >= 0; i--) {
      const wave = this.echoWaves[i];
      wave.radius += 320 * dt;
      wave.alpha = Math.max(0, 1 - wave.radius / wave.maxRadius);
      for (const w of this.level.walls) {
        if (w.kind === 'secret' && !w.revealed && !w.broken) {
          const mx = (w.x1 + w.x2) * 0.5;
          const my = (w.y1 + w.y2) * 0.5;
          if (Math.hypot(mx - wave.x, my - wave.y) <= wave.radius) {
            w.revealed = true;
            this.spawnBurst(mx, my, '#E4C57E', 10, 'dot');
            this.spawnCallout(mx, my - 12, 'FRACTURE DETECTED', '#E4C57E');
          }
        }
      }
      if (wave.radius >= wave.maxRadius) {
        this.echoWaves.splice(i, 1);
      }
    }

    // Player trail update
    if (Math.hypot(p.vx, p.vy) > 130 || isPhasing) {
      p.trail.push({ x: p.x, y: p.y, alpha: 0.75, phase: isPhasing });
      if (p.trail.length > 14) p.trail.shift();
    }
    for (let i = p.trail.length - 1; i >= 0; i--) {
      p.trail[i].alpha -= dt * 2.8;
      if (p.trail[i].alpha <= 0) p.trail.splice(i, 1);
    }

    // Check Exit Vault completion
    if (
      this.level.exitOpen &&
      Math.hypot(p.x - this.level.exit.x, p.y - this.level.exit.y) <
        this.level.exitRadius + p.radius * 0.35
    ) {
      this.score += 500 + this.level.sector * 150;
      if (this.damageTakenRun === 0) {
        this.unlockAchievement('golden_flow');
      }
      if (this.score > this.save.bestScore) {
        this.save.bestScore = this.score;
      }
      if (this.level.sector + 1 > this.save.deepestSector) {
        this.save.deepestSector = this.level.sector;
      }
      persistSave(this.save);
      this.sound.playSectorClear();
      this.phase = 'sector_clear';
      this.keysHeld.clear();
      this.syncBodyState();
      this.emitSnapshot(true);
      return;
    }

    // Smooth spring-damped camera tracking player, clamped cleanly to maze bounds
    const halfViewW = (this.viewW * 0.5) / this.zoom;
    const halfViewH = (this.viewH * 0.5) / this.zoom;
    const padX = 48;
    const padY = 48;
    let targetCamX = p.x;
    let targetCamY = p.y;
    if (this.level.width + padX * 2 <= halfViewW * 2) {
      targetCamX = this.level.width * 0.5;
    } else {
      targetCamX = Math.max(halfViewW - padX, Math.min(this.level.width - halfViewW + padX, p.x));
    }
    if (this.level.height + padY * 2 <= halfViewH * 2) {
      targetCamY = this.level.height * 0.5;
    } else {
      targetCamY = Math.max(halfViewH - padY, Math.min(this.level.height - halfViewH + padY, p.y));
    }
    this.cameraX = damp(this.cameraX, targetCamX, 7.5, dt);
    this.cameraY = damp(this.cameraY, targetCamY, 7.5, dt);
  }

  private applyDamage(amount: number): void {
    const p = this.player;
    p.hp = Math.max(0, p.hp - amount);
    p.invulnTimer = 1.25;
    p.hitFlash = 1.0;
    this.damageTakenRun += amount;
    this.hitstopTimer = 0.055;
    this.trauma = Math.min(1, this.trauma + 0.55);
    this.sound.playDamage();
    this.spawnBurst(p.x, p.y, '#D95D43', 18, 'diamond');
    this.spawnCallout(p.x, p.y - 26, `-${amount} INTEGRITY`, '#D95D43');

    if (p.hp <= 0) {
      if (this.score > this.save.bestScore) {
        this.save.bestScore = this.score;
        persistSave(this.save);
      }
      this.phase = 'gameover';
      this.keysHeld.clear();
      this.syncBodyState();
    }
    this.emitSnapshot(true);
  }

  private emitSnapshot(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastSnapshotEmit < 120) return;
    this.lastSnapshotEmit = now;

    const puzzlesSolved =
      this.level.prismPuzzles.filter((p) => p.solved).length +
      this.level.orbPuzzles.filter((o) => o.solved).length;
    const puzzlesTotal = this.level.prismPuzzles.length + this.level.orbPuzzles.length;
    const secretsFound = this.level.secrets.filter((s) => s.discovered).length;
    const dashDur = this.save.loadout.boon === 'twin_dash' ? 0.95 : 1.05;

    this.onSnapshot({
      phase: this.phase,
      sector: this.level.sector,
      biomeName: this.level.biomeName,
      seedCode: this.level.seedCode,
      score: Math.round(this.score),
      bestScore: Math.round(Math.max(this.score, this.save.bestScore)),
      shardsBank: this.save.shardsBank,
      runShards: this.runShards,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      elapsed: this.elapsed,
      puzzlesSolved,
      puzzlesTotal,
      secretsFound,
      secretsTotal: this.level.secrets.length,
      exitOpen: this.level.exitOpen,
      inventory: { ...this.player.inventory },
      activeEffects: { ...this.player.activeEffects },
      dashCharges: this.player.dashCharges,
      maxDashCharges: this.player.maxDashCharges,
      dashCooldownPct:
        this.player.dashCharges < this.player.maxDashCharges
          ? Math.max(0, Math.min(1, 1 - this.player.dashCooldown / dashDur))
          : 1,
      nearInteractLabel: this.nearInteractLabel,
      muted: this.save.muted,
      damageTakenRun: this.damageTakenRun,
      achievementsUnlocked: [...this.save.achievements],
      recentToast: this.toast,
      customLoadout: {
        boon: this.save.loadout.boon,
        sigil: this.save.loadout.sigil,
        extraCharges: { ...this.save.loadout.extraCharges },
      },
      deepestSector: this.save.deepestSector,
    });
  }
}
