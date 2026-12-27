import {
  BIOME_PALETTES,
  BiomeId,
  EchoWave,
  MazeLevel,
  PlayerState,
  POWERUP_META,
  SIGIL_COLORS,
  SigilStyle,
} from './types';
import { getMirrorEndpoints } from './physics';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'dot' | 'diamond' | 'ring';
}

export interface FloatingCallout {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RenderContextState {
  level: MazeLevel;
  player: PlayerState;
  cameraX: number;
  cameraY: number;
  zoom: number;
  shakeX: number;
  shakeY: number;
  time: number;
  echoWaves: EchoWave[];
  particles: Particle[];
  callouts: FloatingCallout[];
  sigil: SigilStyle;
  isTitle: boolean;
  nearMirrorId: string | null;
  echoGuideActive: boolean;
  dragTarget?: { x: number; y: number } | null;
}

function drawSierpinski(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  depth: number
): void {
  if (depth <= 0) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    return;
  }
  const mx12 = (x1 + x2) * 0.5;
  const my12 = (y1 + y2) * 0.5;
  const mx23 = (x2 + x3) * 0.5;
  const my23 = (y2 + y3) * 0.5;
  const mx31 = (x3 + x1) * 0.5;
  const my31 = (y3 + y1) * 0.5;
  drawSierpinski(ctx, x1, y1, mx12, my12, mx31, my31, depth - 1);
  drawSierpinski(ctx, mx12, my12, x2, y2, mx23, my23, depth - 1);
  drawSierpinski(ctx, mx31, my31, mx23, my23, x3, y3, depth - 1);
}

function drawKochSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  depth: number
): void {
  if (depth <= 0) {
    ctx.lineTo(x2, y2);
    return;
  }
  const dx = x2 - x1;
  const dy = y2 - y1;
  const ax = x1 + dx / 3;
  const ay = y1 + dy / 3;
  const bx = x1 + (2 * dx) / 3;
  const by = y1 + (2 * dy) / 3;
  const angle = Math.atan2(dy, dx) - Math.PI / 3;
  const len = Math.hypot(dx, dy) / 3;
  const px = ax + Math.cos(angle) * len;
  const py = ay + Math.sin(angle) * len;
  drawKochSegment(ctx, x1, y1, ax, ay, depth - 1);
  drawKochSegment(ctx, ax, ay, px, py, depth - 1);
  drawKochSegment(ctx, px, py, bx, by, depth - 1);
  drawKochSegment(ctx, bx, by, x2, y2, depth - 1);
}

function drawGoldenSpiral(ctx: CanvasRenderingContext2D, size: number): void {
  let r = size * 0.08;
  let angle = 0;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  const steps = 64;
  for (let i = 1; i <= steps; i++) {
    angle += 0.24;
    r = size * 0.06 * Math.exp(0.18 * angle * 0.55);
    if (r > size * 0.92) break;
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.stroke();
}

function drawFractalMotif(
  ctx: CanvasRenderingContext2D,
  kind: BiomeId,
  x: number,
  y: number,
  size: number,
  rotation: number,
  depth: number,
  strokeStyle: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 1;

  if (kind === 'sierpinski') {
    const r = size;
    ctx.beginPath();
    drawSierpinski(
      ctx,
      Math.cos(-Math.PI / 2) * r,
      Math.sin(-Math.PI / 2) * r,
      Math.cos(Math.PI / 6) * r,
      Math.sin(Math.PI / 6) * r,
      Math.cos((5 * Math.PI) / 6) * r,
      Math.sin((5 * Math.PI) / 6) * r,
      depth
    );
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'koch') {
    const r = size * 0.9;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < 6; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % 6];
      drawKochSegment(ctx, x1, y1, x2, y2, Math.min(2, depth));
    }
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.57, 0, Math.PI * 2);
    ctx.stroke();
    drawGoldenSpiral(ctx, size);
    ctx.rotate(Math.PI);
    drawGoldenSpiral(ctx, size * 0.85);
  }
  ctx.restore();
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  sides: number,
  rotation: number
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i * Math.PI * 2) / sides;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// Cached offscreen static drafting plate (floor, grid, recursive fractals)
let cachedPlateKey = '';
let cachedPlateCanvas: HTMLCanvasElement | null = null;

function getStaticPlateCanvas(level: MazeLevel): HTMLCanvasElement {
  const key = `${level.seed}_${level.sector}_${level.biome}_${level.width}_${level.height}`;
  if (cachedPlateCanvas && cachedPlateKey === key) {
    return cachedPlateCanvas;
  }

  const palette = BIOME_PALETTES[level.biome];
  const off = document.createElement('canvas');
  off.width = level.width;
  off.height = level.height;
  const octx = off.getContext('2d');
  if (octx) {
    octx.fillStyle = 'rgba(20, 27, 38, 0.56)';
    octx.fillRect(0, 0, level.width, level.height);

    // Subtle cell checkerboard + drafting chamber tints
    for (const cell of level.cells) {
      if ((cell.col + cell.row) % 2 === 0) {
        octx.fillStyle = palette.floorTile;
        octx.fillRect(cell.x, cell.y, level.cellSize, level.cellSize);
      }
      if (cell.isPuzzleHall) {
        octx.fillStyle = 'rgba(216, 180, 100, 0.045)';
        octx.fillRect(cell.x, cell.y, level.cellSize, level.cellSize);
      }
    }

    // Fine millimeter drafting grid
    octx.strokeStyle = palette.bgGrid;
    octx.lineWidth = 1;
    octx.beginPath();
    const gridStep = 40;
    for (let gx = 0; gx <= level.width; gx += gridStep) {
      octx.moveTo(gx, 0);
      octx.lineTo(gx, level.height);
    }
    for (let gy = 0; gy <= level.height; gy += gridStep) {
      octx.moveTo(0, gy);
      octx.lineTo(level.width, gy);
    }
    octx.stroke();

    // Subtle cell corner registration crosses (authentic drafting plate aesthetic)
    octx.strokeStyle = 'rgba(201, 162, 85, 0.12)';
    octx.beginPath();
    for (let r = 0; r <= level.rows; r++) {
      for (let c = 0; c <= level.cols; c++) {
        const cx = c * level.cellSize;
        const cy = r * level.cellSize;
        octx.moveTo(cx - 8, cy);
        octx.lineTo(cx + 8, cy);
        octx.moveTo(cx, cy - 8);
        octx.lineTo(cx, cy + 8);
      }
    }
    octx.stroke();

    // Recursive Fractal Floor Engravings (cached at high crispness!)
    for (const dec of level.decorations) {
      drawFractalMotif(
        octx,
        dec.kind,
        dec.x,
        dec.y,
        dec.size,
        dec.rotation,
        dec.depth,
        palette.fractalStroke
      );
    }
  }

  cachedPlateKey = key;
  cachedPlateCanvas = off;
  return off;
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderContextState
): void {
  const { level, player, cameraX, cameraY, zoom, shakeX, shakeY, time } = state;
  const palette = BIOME_PALETTES[level.biome];
  const sigil = SIGIL_COLORS[state.sigil];

  // 1. Background Mineral Slate Canvas + Infinite Drafting Grid
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = palette.bgGrid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const bgStep = 40;
  for (let gx = 0; gx < width; gx += bgStep) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
  }
  for (let gy = 0; gy < height; gy += bgStep) {
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
  }
  ctx.stroke();

  ctx.save();
  ctx.translate(width * 0.5 + shakeX, height * 0.5 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-cameraX, -cameraY);

  // 2. Cached Drafting Plate & Recursive Fractal Engravings (single blit!)
  const plate = getStaticPlateCanvas(level);
  ctx.drawImage(plate, 0, 0);

  // Subtle highlight for discovered secret alcoves
  for (const cell of level.cells) {
    if (cell.isSecret && cell.visited) {
      ctx.fillStyle = 'rgba(62, 168, 156, 0.08)';
      ctx.fillRect(cell.x, cell.y, level.cellSize, level.cellSize);
    }
  }

  // Slow ambient rotation on centerpiece Prism Hall ring only
  for (const pp of level.prismPuzzles) {
    ctx.save();
    ctx.translate(pp.roomCenter.x, pp.roomCenter.y);
    ctx.rotate(time * 0.08);
    ctx.strokeStyle = 'rgba(228, 197, 126, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 142, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Gravity Wells (fast layered harmonic fields — zero per-frame gradient allocation)
  for (const well of level.gravityWells) {
    const isPull = well.strength > 0;
    const baseCol = isPull ? '62, 168, 156' : '217, 93, 67';
    const suppressed = player.activeEffects.anchor > 0;
    ctx.fillStyle = `rgba(${baseCol}, ${suppressed ? 0.03 : 0.09})`;
    ctx.beginPath();
    ctx.arc(well.x, well.y, well.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(${baseCol}, ${suppressed ? 0.04 : 0.12})`;
    ctx.beginPath();
    ctx.arc(well.x, well.y, well.radius * 0.52, 0, Math.PI * 2);
    ctx.fill();

    // Animated harmonic rings
    for (let i = 0; i < 2; i++) {
      const t = ((time * (isPull ? -0.45 : 0.45) + i / 2) % 1 + 1) % 1;
      const rr = well.radius * t;
      ctx.strokeStyle = `rgba(${baseCol}, ${(1 - t) * (suppressed ? 0.14 : 0.45)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(well.x, well.y, rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Center node sigil
    ctx.fillStyle = `rgba(${baseCol}, ${suppressed ? 0.3 : 0.9})`;
    drawPolygon(ctx, well.x, well.y, 9, isPull ? 6 : 4, time * (isPull ? -0.6 : 0.8));
    ctx.fill();
  }

  // 5. Spawn Ring & Exit Vault Portal
  ctx.save();
  ctx.strokeStyle = 'rgba(242, 236, 225, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(level.spawn.x, level.spawn.y, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Exit Vault Portal
  ctx.save();
  const exitColor = level.exitOpen ? '#59C2B5' : '#D95D43';
  const exitRgb = level.exitOpen ? '89, 194, 181' : '217, 93, 67';
  ctx.fillStyle = `rgba(${exitRgb}, ${level.exitOpen ? 0.14 : 0.08})`;
  ctx.beginPath();
  ctx.arc(level.exit.x, level.exit.y, level.exitRadius * 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(${exitRgb}, ${level.exitOpen ? 0.22 : 0.12})`;
  ctx.beginPath();
  ctx.arc(level.exit.x, level.exit.y, level.exitRadius * 1.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = exitColor;
  ctx.lineWidth = 2.6;
  drawPolygon(ctx, level.exit.x, level.exit.y, level.exitRadius, 8, time * (level.exitOpen ? 0.5 : 0.1));
  ctx.stroke();

  ctx.lineWidth = 1.6;
  drawPolygon(
    ctx,
    level.exit.x,
    level.exit.y,
    level.exitRadius * 0.68,
    4,
    -time * (level.exitOpen ? 0.9 : 0.15)
  );
  ctx.stroke();

  ctx.fillStyle = level.exitOpen ? 'rgba(89, 194, 181, 0.25)' : 'rgba(20, 14, 16, 0.7)';
  ctx.beginPath();
  ctx.arc(level.exit.x, level.exit.y, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F2ECE1';
  ctx.font = '600 10px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(level.exitOpen ? 'EXIT OPEN' : 'LOCKED', level.exit.x, level.exit.y + level.exitRadius + 16);
  ctx.restore();

  // Secret Warp Shortcut inside deepest secret alcove (Sector >= 2)
  if (level.warpTarget) {
    const warpSec = level.secrets.find((s) => s.hasWarp);
    if (warpSec && warpSec.discovered) {
      ctx.save();
      ctx.strokeStyle = '#E4C57E';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(warpSec.center.x, warpSec.center.y + 58, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(228, 197, 126, 0.22)';
      ctx.fill();
      ctx.fillStyle = '#E4C57E';
      ctx.font = '600 9px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WARP', warpSec.center.x, warpSec.center.y + 84);
      ctx.restore();
    }
  }

  // 6. Orb Socket Puzzles (socket + tether + movable physics orb)
  for (const op of level.orbPuzzles) {
    const col = op.solved ? '#59C2B5' : '#E4C57E';
    const sides = op.shape === 'triangle' ? 3 : op.shape === 'hex' ? 6 : 4;

    if (!op.solved) {
      ctx.save();
      ctx.strokeStyle = 'rgba(228, 197, 126, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(op.orbPos.x, op.orbPos.y);
      ctx.lineTo(op.socketPos.x, op.socketPos.y);
      ctx.stroke();
      ctx.restore();
    }

    // Socket glyph
    ctx.save();
    ctx.fillStyle = op.solved ? 'rgba(89, 194, 181, 0.22)' : 'rgba(228, 197, 126, 0.08)';
    ctx.strokeStyle = col;
    ctx.lineWidth = op.solved ? 2.6 : 1.8;
    drawPolygon(ctx, op.socketPos.x, op.socketPos.y, op.socketRadius, sides, op.solved ? time * 0.4 : 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Movable Brass Orb
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.arc(op.orbPos.x + 3, op.orbPos.y + 5, op.orbRadius, 0, Math.PI * 2);
    ctx.fill();

    const oGrad = ctx.createRadialGradient(
      op.orbPos.x - 5,
      op.orbPos.y - 6,
      2,
      op.orbPos.x,
      op.orbPos.y,
      op.orbRadius
    );
    if (op.solved) {
      oGrad.addColorStop(0, '#D9FFF9');
      oGrad.addColorStop(0.55, '#59C2B5');
      oGrad.addColorStop(1, '#1F5C55');
    } else {
      oGrad.addColorStop(0, '#FFF1D0');
      oGrad.addColorStop(0.55, '#C9A255');
      oGrad.addColorStop(1, '#614820');
    }
    ctx.fillStyle = oGrad;
    ctx.beginPath();
    ctx.arc(op.orbPos.x, op.orbPos.y, op.orbRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F2ECE1';
    ctx.lineWidth = 1.4;
    drawPolygon(ctx, op.orbPos.x, op.orbPos.y, op.orbRadius * 0.56, sides, time * 0.6);
    ctx.stroke();
    ctx.restore();
  }

  // 7. Prism Beam Puzzles (emitter, rays, mirrors, receptor)
  for (const pp of level.prismPuzzles) {
    // Laser beam segments
    if (pp.beamSegments.length > 0) {
      const beamCol = pp.solved ? '#59C2B5' : '#E8C574';
      const beamGlow = pp.solved ? 'rgba(89, 194, 181, 0.28)' : 'rgba(232, 197, 116, 0.26)';
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = beamGlow;
      ctx.lineWidth = 11;
      ctx.beginPath();
      for (const s of pp.beamSegments) {
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
      }
      ctx.stroke();

      ctx.strokeStyle = beamCol;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    // Emitter pedestal
    ctx.save();
    ctx.translate(pp.emitter.x, pp.emitter.y);
    ctx.rotate(pp.emitterDir);
    ctx.fillStyle = '#242D3B';
    ctx.strokeStyle = '#E4C57E';
    ctx.lineWidth = 2;
    drawPolygon(ctx, 0, 0, 17, 6, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF3CE';
    ctx.beginPath();
    ctx.arc(8, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Receptor crystal
    ctx.save();
    const recColor = pp.solved ? '#59C2B5' : '#D95D43';
    ctx.strokeStyle = recColor;
    ctx.fillStyle = pp.solved ? 'rgba(89, 194, 181, 0.28)' : 'rgba(217, 93, 67, 0.14)';
    ctx.lineWidth = 2.4;
    drawPolygon(ctx, pp.receptor.x, pp.receptor.y, pp.receptorRadius, 4, Math.PI / 4 + (pp.solved ? time * 0.7 : 0));
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pp.solved ? '#E5FFFA' : '#F2ECE1';
    ctx.font = '600 9px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pp.solved ? 'ALIGNED' : 'RECEPTOR', pp.receptor.x, pp.receptor.y + pp.receptorRadius + 14);
    ctx.restore();

    // Mirror nodes
    for (const m of pp.mirrors) {
      const seg = getMirrorEndpoints(m);
      const isNear = m.id === state.nearMirrorId && !state.isTitle;
      ctx.save();
      // Rotating brass base ring
      ctx.strokeStyle = isNear ? '#F2ECE1' : 'rgba(201, 162, 85, 0.35)';
      ctx.lineWidth = isNear ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 26, 0, Math.PI * 2);
      ctx.stroke();

      // Mirror facet bar
      ctx.strokeStyle = m.lit ? '#FFFDF5' : '#B6C1CF';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      ctx.strokeStyle = m.lit ? '#E4C57E' : '#4C5A6E';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Center pivot pin
      ctx.fillStyle = '#E4C57E';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 4.5, 0, Math.PI * 2);
      ctx.fill();

      if (isNear && !pp.solved) {
        ctx.fillStyle = '#F2ECE1';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('[E] / CLICK', m.x, m.y - 34);
      }
      ctx.restore();
    }
  }

  // 8. Kinetic Bumper Prisms
  for (const b of level.bumpers) {
    ctx.save();
    const scale = 1 + b.flash * 0.24;
    ctx.translate(b.x, b.y);
    ctx.scale(scale, scale);
    ctx.fillStyle = b.flash > 0.1 ? '#FFF4D8' : '#24313E';
    ctx.strokeStyle = b.flash > 0.1 ? '#E4C57E' : palette.accent;
    ctx.lineWidth = 2.4;
    drawPolygon(ctx, 0, 0, b.radius, b.sides, b.rotation + time * 0.2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(242, 236, 225, 0.35)';
    ctx.lineWidth = 1;
    drawPolygon(ctx, 0, 0, b.radius * 0.52, b.sides, b.rotation + time * 0.2);
    ctx.stroke();
    ctx.restore();
  }

  // 9. Pickups (Relic Shards & Power-Up Artifacts)
  for (const item of level.pickups) {
    if (item.collected) continue;
    const bob = Math.sin(time * 3.2 + item.bobPhase) * 3.5;
    const ix = item.x;
    const iy = item.y + bob;
    ctx.save();
    if (item.kind === 'shard') {
      ctx.fillStyle = 'rgba(228, 197, 126, 0.2)';
      ctx.beginPath();
      ctx.arc(ix, iy, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E4C57E';
      ctx.strokeStyle = '#FFF9E8';
      ctx.lineWidth = 1.4;
      drawPolygon(ctx, ix, iy, 8.5, 4, time * 0.9 + item.bobPhase);
      ctx.fill();
      ctx.stroke();
    } else {
      const meta = POWERUP_META[item.kind];
      ctx.fillStyle = 'rgba(16, 22, 32, 0.9)';
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 2.2;
      drawPolygon(ctx, ix, iy, 13, 6, time * 0.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = meta.color;
      ctx.beginPath();
      ctx.arc(ix, iy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 10. Walls (solid beveled architectural walls + secret fractured walls)
  // Pass A: subtle cast drop shadows (single batched stroke)
  ctx.lineCap = 'square';
  ctx.strokeStyle = 'rgba(4, 7, 12, 0.52)';
  ctx.lineWidth = 17;
  ctx.beginPath();
  for (const w of level.walls) {
    if (w.broken) continue;
    ctx.moveTo(w.x1 + 3, w.y1 + 5);
    ctx.lineTo(w.x2 + 3, w.y2 + 5);
  }
  ctx.stroke();

  // Pass B: solid walls batched in 3 fast stroke calls
  ctx.beginPath();
  for (const w of level.walls) {
    if (w.broken || w.kind === 'secret') continue;
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
  }
  ctx.strokeStyle = palette.wallEdge;
  ctx.lineWidth = 16;
  ctx.stroke();
  ctx.strokeStyle = palette.wallTop;
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.strokeStyle = palette.wallStroke;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Pass C: secret fractured walls (drawn individually with subtle seam crack or revealed dashes)
  for (const w of level.walls) {
    if (w.broken || w.kind !== 'secret') continue;
    ctx.save();
    const distPlayer = Math.hypot(
      (w.x1 + w.x2) * 0.5 - player.x,
      (w.y1 + w.y2) * 0.5 - player.y
    );
    const nearHint = distPlayer < 135;

    if (w.revealed) {
      ctx.strokeStyle = 'rgba(228, 197, 126, 0.32)';
      ctx.lineWidth = w.thickness;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();

      ctx.strokeStyle = '#E4C57E';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = palette.wallTop;
      ctx.lineWidth = w.thickness;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();

      ctx.strokeStyle = nearHint ? palette.secretHint : palette.wallStroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();

      const mx = (w.x1 + w.x2) * 0.5;
      const my = (w.y1 + w.y2) * 0.5;
      ctx.strokeStyle = nearHint
        ? 'rgba(228, 197, 126, 0.85)'
        : 'rgba(201, 162, 85, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(mx - 6, my - 5);
      ctx.lineTo(mx + 2, my + 1);
      ctx.lineTo(mx - 3, my + 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 11. Swinging Brass Pendulums
  for (const p of level.pendulums) {
    ctx.save();
    // Swing path telegraph arc
    ctx.strokeStyle = 'rgba(217, 93, 67, 0.16)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(
      p.pivotX,
      p.pivotY,
      p.length,
      p.baseAngle - p.maxAngle,
      p.baseAngle + p.maxAngle
    );
    ctx.stroke();
    ctx.setLineDash([]);

    // Rod
    ctx.strokeStyle = 'rgba(201, 162, 85, 0.7)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(p.pivotX, p.pivotY);
    ctx.lineTo(p.bobX, p.bobY);
    ctx.stroke();

    // Pivot pin
    ctx.fillStyle = '#E4C57E';
    ctx.beginPath();
    ctx.arc(p.pivotX, p.pivotY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Pendulum hazard blade bob
    const chronoTint = player.activeEffects.chrono > 0;
    ctx.fillStyle = chronoTint ? '#5F7BA6' : palette.hazard;
    ctx.strokeStyle = '#F2ECE1';
    ctx.lineWidth = 1.8;
    drawPolygon(ctx, p.bobX, p.bobY, p.bobRadius, 4, p.currentAngle);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 12. Echo Pulse Expanding Rings & Beacon Line
  for (const wave of state.echoWaves) {
    ctx.save();
    ctx.strokeStyle = `rgba(228, 197, 126, ${wave.alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(125, 211, 200, ${wave.alpha * 0.55})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, Math.max(0, wave.radius - 14), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (state.echoGuideActive && !state.isTitle) {
    const target = findGuidanceTarget(level);
    if (target) {
      const ang = Math.atan2(target.y - player.y, target.x - player.x);
      ctx.save();
      ctx.strokeStyle = 'rgba(228, 197, 126, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(player.x + Math.cos(ang) * 28, player.y + Math.sin(ang) * 28);
      ctx.lineTo(player.x + Math.cos(ang) * 110, player.y + Math.sin(ang) * 110);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 13. Player Afterimage Trail & Astrolabe Core
  if (!state.isTitle) {
    // Active touch/mouse drag tether & reticle
    if (state.dragTarget) {
      const dist = Math.hypot(state.dragTarget.x - player.x, state.dragTarget.y - player.y);
      if (dist > 10) {
        ctx.save();
        ctx.strokeStyle = 'rgba(228, 197, 126, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(player.x, player.y);
        ctx.lineTo(state.dragTarget.x, state.dragTarget.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(228, 197, 126, 0.78)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(state.dragTarget.x, state.dragTarget.y, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(228, 197, 126, 0.45)';
        ctx.beginPath();
        ctx.arc(state.dragTarget.x, state.dragTarget.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    for (const tr of player.trail) {
      ctx.fillStyle = tr.phase
        ? `rgba(125, 211, 200, ${tr.alpha * 0.45})`
        : `rgba(228, 197, 126, ${tr.alpha * 0.25})`;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, player.radius * (0.45 + tr.alpha * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(player.x, player.y);

    // Phase shift ring aura
    if (player.activeEffects.phase > 0) {
      ctx.strokeStyle = 'rgba(125, 211, 200, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, player.radius + 9, time * 2, time * 2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (player.activeEffects.anchor > 0) {
      ctx.strokeStyle = 'rgba(217, 142, 103, 0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius + 14 + Math.sin(time * 8) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Squash-and-stretch oriented to motion
    const speed = Math.hypot(player.vx, player.vy);
    const moveAngle = speed > 18 ? Math.atan2(player.vy, player.vx) : player.angle;
    ctx.rotate(moveAngle);
    ctx.scale(player.squashX, player.squashY);

    // Soft contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.arc(0, 3, player.radius, 0, Math.PI * 2);
    ctx.fill();

    // Main core body
    ctx.globalAlpha = player.activeEffects.phase > 0 ? 0.65 : 1;
    const isHitFlash = player.hitFlash > 0;
    const pGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, player.radius);
    if (isHitFlash) {
      pGrad.addColorStop(0, '#FFFFFF');
      pGrad.addColorStop(1, '#FFD1C7');
    } else {
      pGrad.addColorStop(0, '#FFF8EA');
      pGrad.addColorStop(0.6, sigil.core);
      pGrad.addColorStop(1, sigil.accent);
    }
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();

    // Astrolabe inner reticle + directional nose chevron
    ctx.strokeStyle = '#121821';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius * 0.56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#121821';
    ctx.beginPath();
    ctx.moveTo(player.radius * 0.78, 0);
    ctx.lineTo(player.radius * 0.28, -4.5);
    ctx.lineTo(player.radius * 0.28, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 14. Pooled Particles
  for (const pt of state.particles) {
    if (!pt.active) continue;
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    if (pt.shape === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (1.8 - a), 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.shape === 'diamond') {
      ctx.fillStyle = pt.color;
      drawPolygon(ctx, pt.x, pt.y, pt.size * a + 1.5, 4, Math.PI / 4);
      ctx.fill();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.4 + a * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 15. Floating Micro-Callouts
  ctx.font = '600 12px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  for (const c of state.callouts) {
    if (!c.active) continue;
    const a = Math.min(1, (c.life / c.maxLife) * 1.6);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(8, 11, 17, 0.85)';
    ctx.fillText(c.text, c.x + 1, c.y + 1);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
    ctx.restore();
  }

  ctx.restore();

  // 16. Chrono Slow atmospheric tint + Low-HP subtle peripheral vignette
  if (player.activeEffects.chrono > 0 && !state.isTitle) {
    ctx.strokeStyle = 'rgba(154, 184, 232, 0.28)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, width - 10, height - 10);
  }
  if (player.hp === 1 && !state.isTitle) {
    const lowGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.34,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    lowGrad.addColorStop(0, 'rgba(217, 93, 67, 0)');
    lowGrad.addColorStop(1, 'rgba(217, 93, 67, 0.24)');
    ctx.fillStyle = lowGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // 17. Corner Fractal Minimap (only during active play on viewports >= 520px wide)
  if (!state.isTitle && width >= 520) {
    drawMinimap(ctx, width, height, level, player);
  }
}

function findGuidanceTarget(level: MazeLevel): { x: number; y: number } | null {
  for (const pp of level.prismPuzzles) {
    if (!pp.solved) return pp.roomCenter;
  }
  for (const op of level.orbPuzzles) {
    if (!op.solved) return op.roomCenter;
  }
  return level.exit;
}

function drawMinimap(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  level: MazeLevel,
  player: PlayerState
): void {
  const mapW = 148;
  const scale = mapW / level.width;
  const mapH = level.height * scale;
  const mx = viewW - mapW - 18;
  const my = viewH - mapH - 18;

  ctx.save();
  ctx.fillStyle = 'rgba(13, 18, 26, 0.86)';
  ctx.strokeStyle = 'rgba(201, 162, 85, 0.32)';
  ctx.lineWidth = 1;
  ctx.fillRect(mx - 6, my - 6, mapW + 12, mapH + 12);
  ctx.strokeRect(mx - 6, my - 6, mapW + 12, mapH + 12);

  // Walls
  ctx.strokeStyle = 'rgba(201, 162, 85, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const w of level.walls) {
    if (w.broken) continue;
    if (w.kind === 'secret' && !w.revealed) continue;
    ctx.moveTo(mx + w.x1 * scale, my + w.y1 * scale);
    ctx.lineTo(mx + w.x2 * scale, my + w.y2 * scale);
  }
  ctx.stroke();

  // Revealed secret alcoves
  for (const sec of level.secrets) {
    const w = level.walls.find((seg) => seg.id === sec.wallId);
    if (sec.discovered || w?.revealed || w?.broken) {
      ctx.fillStyle = sec.discovered ? '#59C2B5' : '#E4C57E';
      ctx.fillRect(mx + sec.center.x * scale - 2.5, my + sec.center.y * scale - 2.5, 5, 5);
    }
  }

  // Puzzle diamonds
  for (const pp of level.prismPuzzles) {
    ctx.fillStyle = pp.solved ? '#59C2B5' : '#E8C574';
    drawPolygon(ctx, mx + pp.roomCenter.x * scale, my + pp.roomCenter.y * scale, 3.6, 4, 0);
    ctx.fill();
  }
  for (const op of level.orbPuzzles) {
    ctx.fillStyle = op.solved ? '#59C2B5' : '#E8C574';
    drawPolygon(ctx, mx + op.roomCenter.x * scale, my + op.roomCenter.y * scale, 3.2, 3, 0);
    ctx.fill();
  }

  // Exit beacon
  ctx.fillStyle = level.exitOpen ? '#59C2B5' : '#D95D43';
  ctx.beginPath();
  ctx.arc(mx + level.exit.x * scale, my + level.exit.y * scale, 4, 0, Math.PI * 2);
  ctx.fill();

  // Player dot
  ctx.fillStyle = '#F2ECE1';
  ctx.beginPath();
  ctx.arc(mx + player.x * scale, my + player.y * scale, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
