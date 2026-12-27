import {
  GravityWell,
  MirrorNode,
  PendulumHazard,
  PrismPuzzle,
  Vec2,
  WallSegment,
} from './types';

export interface SegmentHit {
  hit: boolean;
  nx: number;
  ny: number;
  penetration: number;
  cx: number;
  cy: number;
}

/**
 * Closest point on segment AB to point P, plus circle-vs-capsule collision test.
 */
export function circleVsSegment(
  px: number,
  py: number,
  radius: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  halfThickness: number
): SegmentHit {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0.0001) {
    t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  }
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  const vx = px - cx;
  const vy = py - cy;
  const distSq = vx * vx + vy * vy;
  const minDist = radius + halfThickness;

  if (distSq >= minDist * minDist) {
    return { hit: false, nx: 0, ny: 0, penetration: 0, cx, cy };
  }

  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    return {
      hit: true,
      nx: vx / dist,
      ny: vy / dist,
      penetration: minDist - dist,
      cx,
      cy,
    };
  }
  // Degenerate center overlap: push perpendicular to segment
  const segLen = Math.sqrt(lenSq) || 1;
  return {
    hit: true,
    nx: -dy / segLen,
    ny: dx / segLen,
    penetration: minDist,
    cx,
    cy,
  };
}

export function resolveCircleWallCollision(
  entity: { x: number; y: number; vx: number; vy: number; radius: number },
  wall: WallSegment,
  restitution: number = 0.42
): SegmentHit {
  const hit = circleVsSegment(
    entity.x,
    entity.y,
    entity.radius,
    wall.x1,
    wall.y1,
    wall.x2,
    wall.y2,
    wall.thickness * 0.5
  );
  if (!hit.hit) return hit;

  entity.x += hit.nx * hit.penetration;
  entity.y += hit.ny * hit.penetration;

  const vn = entity.vx * hit.nx + entity.vy * hit.ny;
  if (vn < 0) {
    entity.vx -= (1 + restitution) * vn * hit.nx;
    entity.vy -= (1 + restitution) * vn * hit.ny;
  }
  return hit;
}

/**
 * Ray-vs-line-segment intersection returning parametric t along ray (if hit).
 */
export function rayVsSegment(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number | null {
  const sx = x2 - x1;
  const sy = y2 - y1;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-6) return null;
  const qpx = x1 - ox;
  const qpy = y1 - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;
  if (t > 1e-2 && u >= 0 && u <= 1) {
    return t;
  }
  return null;
}

export function rayVsCircle(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  cx: number,
  cy: number,
  radius: number
): number | null {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - radius * radius;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  const t1 = (-b - sq) / 2;
  if (t1 > 1e-2) return t1;
  const t2 = (-b + sq) / 2;
  if (t2 > 1e-2) return t2;
  return null;
}

/**
 * Mirror endpoints derived from mirror center + normal angle.
 */
export function getMirrorEndpoints(mirror: MirrorNode): { x1: number; y1: number; x2: number; y2: number; nx: number; ny: number } {
  const nx = Math.cos(mirror.angle);
  const ny = Math.sin(mirror.angle);
  // Tangent is perpendicular to normal
  const tx = -ny;
  const ty = nx;
  const half = mirror.length * 0.5;
  return {
    x1: mirror.x - tx * half,
    y1: mirror.y - ty * half,
    x2: mirror.x + tx * half,
    y2: mirror.y + ty * half,
    nx,
    ny,
  };
}

/**
 * Traces the Prism Puzzle beam across reflective mirrors and solid walls.
 * Updates mirror `lit` flags, beamSegments, and returns whether receptor is hit.
 */
export function solvePrismBeam(
  puzzle: PrismPuzzle,
  walls: WallSegment[],
  maxBounces: number = 6
): boolean {
  const segments: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  for (const m of puzzle.mirrors) {
    m.lit = false;
  }

  let ox = puzzle.emitter.x;
  let oy = puzzle.emitter.y;
  let dx = Math.cos(puzzle.emitterDir);
  let dy = Math.sin(puzzle.emitterDir);
  let receptorHit = false;
  let lastMirrorId: string | null = null;

  for (let bounce = 0; bounce < maxBounces; bounce++) {
    let bestT = 1400;
    let hitType: 'none' | 'wall' | 'mirror' | 'receptor' = 'none';
    let hitMirror: MirrorNode | null = null;
    let hitNormal: Vec2 = { x: 0, y: 0 };

    // Test receptor
    const tRec = rayVsCircle(ox, oy, dx, dy, puzzle.receptor.x, puzzle.receptor.y, puzzle.receptorRadius);
    if (tRec !== null && tRec < bestT) {
      bestT = tRec;
      hitType = 'receptor';
    }

    // Test mirrors
    for (const m of puzzle.mirrors) {
      if (m.id === lastMirrorId) continue;
      const seg = getMirrorEndpoints(m);
      const t = rayVsSegment(ox, oy, dx, dy, seg.x1, seg.y1, seg.x2, seg.y2);
      if (t !== null && t < bestT) {
        bestT = t;
        hitType = 'mirror';
        hitMirror = m;
        // Reflect regardless of which face is struck (two-sided polished prism mirror!)
        const dot = dx * seg.nx + dy * seg.ny;
        hitNormal = dot > 0 ? { x: -seg.nx, y: -seg.ny } : { x: seg.nx, y: seg.ny };
      }
    }

    // Test solid unbroken walls
    for (const w of walls) {
      if (w.broken) continue;
      if (w.kind === 'gate' && w.openProgress > 0.7) continue;
      const t = rayVsSegment(ox, oy, dx, dy, w.x1, w.y1, w.x2, w.y2);
      if (t !== null && t < bestT) {
        bestT = t;
        hitType = 'wall';
      }
    }

    const ex = ox + dx * bestT;
    const ey = oy + dy * bestT;
    segments.push({ x1: ox, y1: oy, x2: ex, y2: ey });

    if (hitType === 'receptor') {
      receptorHit = true;
      break;
    }
    if (hitType === 'mirror' && hitMirror) {
      hitMirror.lit = true;
      lastMirrorId = hitMirror.id;
      const dot = dx * hitNormal.x + dy * hitNormal.y;
      dx = dx - 2 * dot * hitNormal.x;
      dy = dy - 2 * dot * hitNormal.y;
      const mag = Math.hypot(dx, dy) || 1;
      dx /= mag;
      dy /= mag;
      ox = ex;
      oy = ey;
      continue;
    }
    break;
  }

  puzzle.beamSegments = segments;
  return receptorHit;
}

/**
 * Computes net gravitational acceleration vector from active Gravity Wells.
 */
export function computeGravityForce(
  px: number,
  py: number,
  wells: GravityWell[]
): Vec2 {
  let ax = 0;
  let ay = 0;
  for (const w of wells) {
    const dx = w.x - px;
    const dy = w.y - py;
    const distSq = dx * dx + dy * dy;
    const rSq = w.radius * w.radius;
    if (distSq < rSq && distSq > 25) {
      const dist = Math.sqrt(distSq);
      const falloff = 1 - dist / w.radius;
      const mag = w.strength * (0.4 + 0.9 * falloff * falloff);
      ax += (dx / dist) * mag;
      ay += (dy / dist) * mag;
    }
  }
  return { x: ax, y: ay };
}

export function updatePendulum(p: PendulumHazard, simDt: number): void {
  p.phase += p.speed * simDt;
  p.currentAngle = p.baseAngle + Math.sin(p.phase) * p.maxAngle;
  p.bobX = p.pivotX + Math.cos(p.currentAngle) * p.length;
  p.bobY = p.pivotY + Math.sin(p.currentAngle) * p.length;
}

export function angleDiff(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function canTriggerBumperChain(times: number[], now: number, windowSec: number = 2.5): boolean {
  const recent = times.filter((t) => now - t <= windowSec);
  return recent.length >= 4;
}

export function normalizeMirrorRotation(angle: number): number {
  const tau = Math.PI * 2;
  return ((angle % tau) + tau) % tau;
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}
