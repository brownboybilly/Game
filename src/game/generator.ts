import { SeededRng, seedToCode } from './rng';
import {
  BIOME_PALETTES,
  BiomeId,
  BumperPrism,
  FractalDecoration,
  GravityWell,
  MazeCell,
  MazeLevel,
  MirrorNode,
  OrbSocketPuzzle,
  PendulumHazard,
  PickupItem,
  PowerUpType,
  PrismPuzzle,
  SecretAlcove,
  Vec2,
  WallSegment,
} from './types';

export const CELL_SIZE = 200;
export const WALL_THICKNESS = 14;
export const PLAYER_RADIUS = 16;

interface EdgeKey {
  c1: number;
  r1: number;
  c2: number;
  r2: number;
}

function edgeId(c1: number, r1: number, c2: number, r2: number): string {
  if (r1 < r2 || (r1 === r2 && c1 < c2)) {
    return `${c1},${r1}-${c2},${r2}`;
  }
  return `${c2},${r2}-${c1},${r1}`;
}

export function getBiomeForSector(sector: number): BiomeId {
  const idx = (Math.max(1, sector) - 1) % 3;
  if (idx === 0) return 'sierpinski';
  if (idx === 1) return 'koch';
  return 'golden';
}

export function computeGridReachability(
  cols: number,
  rows: number,
  openEdges: Set<string>,
  startCol: number,
  startRow: number,
  blockedEdges?: Set<string>
): Map<string, number> {
  const dist = new Map<string, number>();
  const key = (c: number, r: number) => `${c},${r}`;
  const queue: Array<[number, number]> = [[startCol, startRow]];
  dist.set(key(startCol, startRow), 0);

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const [c, r] = queue.shift()!;
    const d = dist.get(key(c, r))!;
    for (const [dc, dr] of dirs) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const eid = edgeId(c, r, nc, nr);
      if (!openEdges.has(eid)) continue;
      if (blockedEdges && blockedEdges.has(eid)) continue;
      const nk = key(nc, nr);
      if (!dist.has(nk)) {
        dist.set(nk, d + 1);
        queue.push([nc, nr]);
      }
    }
  }

  return dist;
}

function makeWallFromEdge(
  c1: number,
  r1: number,
  c2: number,
  r2: number,
  kind: 'solid' | 'secret' | 'gate' = 'solid',
  secretId?: string
): WallSegment {
  const id = `w_${edgeId(c1, r1, c2, r2)}`;
  if (c1 === c2) {
    // Horizontal wall between row min(r1,r2) and max(r1,r2)
    const y = Math.max(r1, r2) * CELL_SIZE;
    const x1 = c1 * CELL_SIZE;
    const x2 = x1 + CELL_SIZE;
    return {
      id,
      x1,
      y1: y,
      x2,
      y2: y,
      thickness: WALL_THICKNESS,
      kind,
      broken: false,
      revealed: false,
      openProgress: 0,
      secretId,
    };
  }
  // Vertical wall between col min(c1,c2) and max(c1,c2)
  const x = Math.max(c1, c2) * CELL_SIZE;
  const y1 = r1 * CELL_SIZE;
  const y2 = y1 + CELL_SIZE;
  return {
    id,
    x1: x,
    y1,
    x2: x,
    y2,
    thickness: WALL_THICKNESS,
    kind,
    broken: false,
    revealed: false,
    openProgress: 0,
    secretId,
  };
}

export function generateMazeLevel(seed: number, sector: number = 1): MazeLevel {
  const rng = new SeededRng(seed + sector * 7919);
  const biome = getBiomeForSector(sector);
  const palette = BIOME_PALETTES[biome];

  const cols = sector === 1 ? 6 : sector === 2 ? 7 : Math.min(8, 6 + Math.floor(sector / 2));
  const rows = sector === 1 ? 5 : sector === 2 ? 5 : Math.min(6, 5 + Math.floor((sector - 1) / 2));
  const width = cols * CELL_SIZE;
  const height = rows * CELL_SIZE;

  const cellKey = (c: number, r: number) => `${c},${r}`;
  const centerOf = (c: number, r: number): Vec2 => ({
    x: c * CELL_SIZE + CELL_SIZE / 2,
    y: r * CELL_SIZE + CELL_SIZE / 2,
  });

  // 1. Randomized DFS recursive backtracker
  const visited = new Set<string>();
  const openEdges = new Set<string>();
  const stack: Array<[number, number]> = [[0, 0]];
  visited.add(cellKey(0, 0));

  const dirs: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (stack.length > 0) {
    const [c, r] = stack[stack.length - 1];
    const neighbors: Array<[number, number]> = [];
    for (const [dc, dr] of dirs) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc >= 0 && nr >= 0 && nc < cols && nr < rows && !visited.has(cellKey(nc, nr))) {
        neighbors.push([nc, nr]);
      }
    }
    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }
    const [nc, nr] = rng.pick(neighbors);
    openEdges.add(edgeId(c, r, nc, nr));
    visited.add(cellKey(nc, nr));
    stack.push([nc, nr]);
  }

  // 2. Spawn & Exit (maximum BFS distance from spawn)
  const spawnCol = 0;
  const spawnRow = rng.int(0, rows - 1);
  const distFromSpawn = computeGridReachability(cols, rows, openEdges, spawnCol, spawnRow);
  let exitCol = cols - 1;
  let exitRow = rows - 1;
  let bestDist = -1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (c === spawnCol && r === spawnRow) continue;
      const d = distFromSpawn.get(cellKey(c, r)) ?? 0;
      if (d > bestDist || (d === bestDist && rng.next() > 0.5)) {
        bestDist = d;
        exitCol = c;
        exitRow = r;
      }
    }
  }

  // 3. Reserve a 2x2 Prism Hall NOT overlapping Spawn or Exit
  const puzzleHallCells = new Set<string>();
  const prismCandidates: Array<[number, number]> = [];
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      const coords = [
        [c, r],
        [c + 1, r],
        [c, r + 1],
        [c + 1, r + 1],
      ];
      const conflict = coords.some(
        ([cc, rr]) =>
          (cc === spawnCol && rr === spawnRow) || (cc === exitCol && rr === exitRow)
      );
      if (!conflict) {
        prismCandidates.push([c, r]);
      }
    }
  }
  const prismOrigin =
    prismCandidates.length > 0 ? rng.pick(prismCandidates) : [1, 1];
  const [pc, pr] = prismOrigin;
  // Open all 4 internal edges inside the 2x2 Prism Hall
  openEdges.add(edgeId(pc, pr, pc + 1, pr));
  openEdges.add(edgeId(pc, pr + 1, pc + 1, pr + 1));
  openEdges.add(edgeId(pc, pr, pc, pr + 1));
  openEdges.add(edgeId(pc + 1, pr, pc + 1, pr + 1));
  for (let dr = 0; dr <= 1; dr++) {
    for (let dc = 0; dc <= 1; dc++) {
      puzzleHallCells.add(cellKey(pc + dc, pr + dr));
    }
  }

  // 4. Carve a couple of braid loops (keep some dead ends for secret rooms!)
  const closedEdges: EdgeKey[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (c + 1 < cols && !openEdges.has(edgeId(c, r, c + 1, r))) {
        closedEdges.push({ c1: c, r1: r, c2: c + 1, r2: r });
      }
      if (r + 1 < rows && !openEdges.has(edgeId(c, r, c, r + 1))) {
        closedEdges.push({ c1: c, r1: r, c2: c, r2: r + 1 });
      }
    }
  }
  rng.shuffle(closedEdges);
  const braidCount = Math.min(3, Math.floor(closedEdges.length * 0.22));
  for (let i = 0; i < braidCount; i++) {
    const e = closedEdges[i];
    openEdges.add(edgeId(e.c1, e.r1, e.c2, e.r2));
  }

  // 5. Select Orb Socket Puzzle cells (separate from Spawn, Exit, Prism Hall)
  const orbCellCandidates: Array<[number, number]> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = cellKey(c, r);
      if (puzzleHallCells.has(k)) continue;
      if (c === spawnCol && r === spawnRow) continue;
      if (c === exitCol && r === exitRow) continue;
      orbCellCandidates.push([c, r]);
    }
  }
  rng.shuffle(orbCellCandidates);
  const orbTargetCount = sector === 1 ? 1 : Math.min(3, 1 + Math.floor(sector / 2));
  const orbCells = orbCellCandidates.slice(0, orbTargetCount);
  const orbCellSet = new Set(orbCells.map(([c, r]) => cellKey(c, r)));

  // 6. Select Secret Alcoves (dead-end cells OR carved branch NOT blocking Spawn->Exit or puzzles)
  const criticalSet = new Set<string>([
    cellKey(spawnCol, spawnRow),
    cellKey(exitCol, exitRow),
    ...puzzleHallCells,
    ...orbCellSet,
  ]);
  const allTargets = [
    cellKey(exitCol, exitRow),
    ...Array.from(puzzleHallCells),
    ...Array.from(orbCellSet),
  ];

  const secretEdgeSet = new Set<string>();
  const secretCellSet = new Set<string>();
  const secrets: SecretAlcove[] = [];
  const desiredSecrets = Math.min(3, 2 + Math.floor((sector - 1) / 2));

  // Prefer degree-1 dead ends first
  const nonCritical: Array<{ c: number; r: number; deg: number; openNbr: [number, number] }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = cellKey(c, r);
      if (criticalSet.has(k)) continue;
      const openNbrs: Array<[number, number]> = [];
      for (const [dc, dr] of dirs) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc >= 0 && nr >= 0 && nc < cols && nr < rows && openEdges.has(edgeId(c, r, nc, nr))) {
          openNbrs.push([nc, nr]);
        }
      }
      if (openNbrs.length >= 1) {
        nonCritical.push({ c, r, deg: openNbrs.length, openNbr: openNbrs[0] });
      }
    }
  }
  nonCritical.sort((a, b) => a.deg - b.deg || (rng.next() - 0.5));

  for (const cand of nonCritical) {
    if (secrets.length >= desiredSecrets) break;
    if (cand.deg !== 1) continue;
    const eid = edgeId(cand.c, cand.r, cand.openNbr[0], cand.openNbr[1]);
    const testBlocked = new Set(secretEdgeSet);
    testBlocked.add(eid);
    const reach = computeGridReachability(cols, rows, openEdges, spawnCol, spawnRow, testBlocked);
    const allReachable = allTargets.every((tk) => reach.has(tk));
    if (!allReachable) continue;

    const secretId = `sec_${secrets.length}`;
    secretEdgeSet.add(eid);
    secretCellSet.add(cellKey(cand.c, cand.r));
    secrets.push({
      id: secretId,
      col: cand.c,
      row: cand.r,
      center: centerOf(cand.c, cand.r),
      wallId: `w_${eid}`,
      discovered: false,
      hasWarp: false,
    });
  }

  // Fallback: if fewer than 2 natural dead-ends, seal a non-critical closed-off cell wall
  if (secrets.length < 2) {
    const extras = nonCritical.filter((n) => !secretCellSet.has(cellKey(n.c, n.r)));
    for (const cand of extras) {
      if (secrets.length >= 2) break;
      const openNbrs: Array<[number, number]> = [];
      for (const [dc, dr] of dirs) {
        const nc = cand.c + dc;
        const nr = cand.r + dr;
        if (nc >= 0 && nr >= 0 && nc < cols && nr < rows && openEdges.has(edgeId(cand.c, cand.r, nc, nr))) {
          openNbrs.push([nc, nr]);
        }
      }
      if (openNbrs.length === 0) continue;
      const testBlocked = new Set(secretEdgeSet);
      const cellEids = openNbrs.map(([nc, nr]) => edgeId(cand.c, cand.r, nc, nr));
      cellEids.forEach((id) => testBlocked.add(id));
      const reach = computeGridReachability(cols, rows, openEdges, spawnCol, spawnRow, testBlocked);
      if (allTargets.every((tk) => reach.has(tk))) {
        // Turn the first edge into secret wall, keep others solid
        const firstEid = cellEids[0];
        const secretId = `sec_${secrets.length}`;
        secretEdgeSet.add(firstEid);
        secretCellSet.add(cellKey(cand.c, cand.r));
        for (let i = 1; i < cellEids.length; i++) {
          openEdges.delete(cellEids[i]);
        }
        secrets.push({
          id: secretId,
          col: cand.c,
          row: cand.r,
          center: centerOf(cand.c, cand.r),
          wallId: `w_${firstEid}`,
          discovered: false,
          hasWarp: false,
        });
      }
    }
  }

  // 7. Build Wall Segments (outer perimeter + internal closed edges + secret walls)
  const walls: WallSegment[] = [];
  // Outer perimeter
  walls.push({
    id: 'border_top',
    x1: 0,
    y1: 0,
    x2: width,
    y2: 0,
    thickness: WALL_THICKNESS,
    kind: 'solid',
    broken: false,
    revealed: true,
    openProgress: 0,
  });
  walls.push({
    id: 'border_bottom',
    x1: 0,
    y1: height,
    x2: width,
    y2: height,
    thickness: WALL_THICKNESS,
    kind: 'solid',
    broken: false,
    revealed: true,
    openProgress: 0,
  });
  walls.push({
    id: 'border_left',
    x1: 0,
    y1: 0,
    x2: 0,
    y2: height,
    thickness: WALL_THICKNESS,
    kind: 'solid',
    broken: false,
    revealed: true,
    openProgress: 0,
  });
  walls.push({
    id: 'border_right',
    x1: width,
    y1: 0,
    x2: width,
    y2: height,
    thickness: WALL_THICKNESS,
    kind: 'solid',
    broken: false,
    revealed: true,
    openProgress: 0,
  });

  const secretIdByEdge = new Map<string, string>();
  for (const s of secrets) {
    secretIdByEdge.set(s.wallId.replace(/^w_/, ''), s.id);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (c + 1 < cols) {
        const eid = edgeId(c, r, c + 1, r);
        if (secretEdgeSet.has(eid)) {
          walls.push(makeWallFromEdge(c, r, c + 1, r, 'secret', secretIdByEdge.get(eid)));
        } else if (!openEdges.has(eid)) {
          walls.push(makeWallFromEdge(c, r, c + 1, r, 'solid'));
        }
      }
      if (r + 1 < rows) {
        const eid = edgeId(c, r, c, r + 1);
        if (secretEdgeSet.has(eid)) {
          walls.push(makeWallFromEdge(c, r, c, r + 1, 'secret', secretIdByEdge.get(eid)));
        } else if (!openEdges.has(eid)) {
          walls.push(makeWallFromEdge(c, r, c, r + 1, 'solid'));
        }
      }
    }
  }

  // 8. Build Cells metadata
  const cells: MazeCell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = cellKey(c, r);
      cells.push({
        col: c,
        row: r,
        x: c * CELL_SIZE,
        y: r * CELL_SIZE,
        isPuzzleHall: puzzleHallCells.has(k),
        isSecret: secretCellSet.has(k),
        isSpawn: c === spawnCol && r === spawnRow,
        isExit: c === exitCol && r === exitRow,
        visited: false,
      });
    }
  }

  // 9. Build Prism Beam Puzzle inside the carved 2x2 Prism Hall
  const hallLeft = pc * CELL_SIZE;
  const hallTop = pr * CELL_SIZE;
  const hallCenter: Vec2 = { x: hallLeft + CELL_SIZE, y: hallTop + CELL_SIZE };
  // Emitter top-left shooting right (0 rad) -> Mirror 1 at top-right (target normal reflects down: PI/2) ->
  // Mirror 2 at bottom-right (target normal reflects left: PI) -> Receptor at bottom-left!
  // Let's verify reflection math:
  // Incident dir d = (dx, dy), mirror normal n (unit). Reflected r = d - 2*(d·n)*n.
  // For d = (1, 0) to reflect to (0, 1): n = normalize(-1, 1) => angle = 3*PI/4 (135 deg)
  // For d = (0, 1) to reflect to (-1, 0): n = normalize(-1, -1) => angle = -3*PI/4 (225 deg)
  const prismPuzzles: PrismPuzzle[] = [];
  const pId = `prism_${sector}_0`;
  const emitterPos: Vec2 = { x: hallLeft + 68, y: hallTop + 76 };
  const m1Pos: Vec2 = { x: hallLeft + CELL_SIZE * 2 - 76, y: hallTop + 76 };
  const m2Pos: Vec2 = { x: hallLeft + CELL_SIZE * 2 - 76, y: hallTop + CELL_SIZE * 2 - 76 };
  const receptorPos: Vec2 = { x: hallLeft + 88, y: hallTop + CELL_SIZE * 2 - 76 };

  const stepAngle = Math.PI / 4; // 45 degree crisp clicks
  const m1Target = (3 * Math.PI) / 4;
  const m2Target = (-3 * Math.PI) / 4;
  // Offset by +90° (reflects up toward top wall) or +45° (readable diagonal)
  const m1Offset = rng.pick([Math.PI / 2, (3 * Math.PI) / 2]);
  const m2Offset = rng.pick([Math.PI / 2, stepAngle]);

  const mirrors: MirrorNode[] = [
    {
      id: `${pId}_m1`,
      puzzleId: pId,
      x: m1Pos.x,
      y: m1Pos.y,
      angle: m1Target + m1Offset,
      targetAngle: m1Target,
      stepAngle,
      length: 56,
      lit: true,
      highlight: 0,
    },
    {
      id: `${pId}_m2`,
      puzzleId: pId,
      x: m2Pos.x,
      y: m2Pos.y,
      angle: m2Target + m2Offset,
      targetAngle: m2Target,
      stepAngle,
      length: 56,
      lit: false,
      highlight: 0,
    },
  ];

  prismPuzzles.push({
    id: pId,
    emitter: emitterPos,
    emitterDir: 0,
    receptor: receptorPos,
    receptorRadius: 22,
    mirrors,
    beamSegments: [],
    solved: false,
    solveTimer: 0,
    entered: false,
    roomCenter: hallCenter,
  });

  // 10. Build Orb Socket Puzzles
  const orbShapes: Array<'triangle' | 'hex' | 'diamond'> = ['triangle', 'hex', 'diamond'];
  const orbPuzzles: OrbSocketPuzzle[] = orbCells.map(([c, r], idx) => {
    const cx = c * CELL_SIZE + CELL_SIZE / 2;
    const cy = r * CELL_SIZE + CELL_SIZE / 2;
    const angle = rng.range(0, Math.PI * 2);
    const dist = 52;
    return {
      id: `orb_${sector}_${idx}`,
      shape: orbShapes[idx % orbShapes.length],
      orbPos: { x: cx - Math.cos(angle) * dist * 0.72, y: cy - Math.sin(angle) * dist * 0.72 },
      orbVel: { x: 0, y: 0 },
      orbRadius: 17,
      socketPos: { x: cx + Math.cos(angle) * dist * 0.78, y: cy + Math.sin(angle) * dist * 0.78 },
      socketRadius: 23,
      solved: false,
      lastPushDistance: 0,
      wasPushed: false,
      roomCenter: { x: cx, y: cy },
    };
  });

  // 11. Secret alcove rewards + occasional warp shortcut
  const pickups: PickupItem[] = [];
  const powerPool: PowerUpType[] = ['phase', 'echo', 'chrono', 'anchor'];
  const exitPos = centerOf(exitCol, exitRow);
  let warpTarget: Vec2 | undefined;

  secrets.forEach((sec, idx) => {
    // Rich shard cluster inside every secret alcove
    pickups.push({
      id: `sec_shard_${idx}_a`,
      x: sec.center.x - 24,
      y: sec.center.y - 12,
      kind: 'shard',
      collected: false,
      bobPhase: rng.range(0, Math.PI * 2),
      isSecret: true,
    });
    pickups.push({
      id: `sec_shard_${idx}_b`,
      x: sec.center.x + 24,
      y: sec.center.y - 12,
      kind: 'shard',
      collected: false,
      bobPhase: rng.range(0, Math.PI * 2),
      isSecret: true,
    });
    pickups.push({
      id: `sec_pu_${idx}`,
      x: sec.center.x,
      y: sec.center.y + 26,
      kind: powerPool[(idx + sector) % powerPool.length],
      collected: false,
      bobPhase: rng.range(0, Math.PI * 2),
      isSecret: true,
    });
    if (idx === secrets.length - 1 && sector >= 2) {
      sec.hasWarp = true;
      warpTarget = { x: exitPos.x - 56, y: exitPos.y };
    }
  });

  // 12. Place ambient shards, power-up pickups, bumpers, gravity wells, and pendulums in free cells
  const freeCells: Array<[number, number]> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = cellKey(c, r);
      if (criticalSet.has(k) || secretCellSet.has(k)) continue;
      freeCells.push([c, r]);
    }
  }
  rng.shuffle(freeCells);

  const gravityWells: GravityWell[] = [];
  const pendulums: PendulumHazard[] = [];
  const bumpers: BumperPrism[] = [];

  freeCells.forEach(([c, r], idx) => {
    const center = centerOf(c, r);
    if (idx < Math.min(3, Math.floor(freeCells.length * 0.28))) {
      // Shards leading player through the fractal corridors
      pickups.push({
        id: `shard_${idx}`,
        x: center.x,
        y: center.y,
        kind: 'shard',
        collected: false,
        bobPhase: rng.range(0, Math.PI * 2),
      });
    } else if (idx === Math.min(3, Math.floor(freeCells.length * 0.28))) {
      pickups.push({
        id: `pu_corridor_${idx}`,
        x: center.x,
        y: center.y,
        kind: rng.pick(powerPool),
        collected: false,
        bobPhase: rng.range(0, Math.PI * 2),
      });
    }

    // Dynamic hazards & physics toys placed carefully so corridors remain readable
    const roll = rng.next();
    if (idx % 4 === 0 && pendulums.length < 2 + sector) {
      pendulums.push({
        id: `pend_${sector}_${pendulums.length}`,
        pivotX: center.x,
        pivotY: center.y - 54,
        length: 84,
        bobRadius: 14,
        maxAngle: rng.range(0.68, 0.92),
        baseAngle: Math.PI / 2,
        speed: rng.range(1.6, 2.2) + Math.min(1.0, (sector - 1) * 0.22),
        phase: rng.range(0, Math.PI * 2),
        currentAngle: Math.PI / 2,
        bobX: center.x,
        bobY: center.y + 30,
      });
    } else if (idx % 3 === 1 && gravityWells.length < 2 + Math.floor(sector / 2)) {
      gravityWells.push({
        id: `well_${sector}_${gravityWells.length}`,
        x: center.x,
        y: center.y,
        radius: 108,
        strength: roll > 0.32 ? 230 : -210, // mix of pull wells & repulsors
        phase: rng.range(0, Math.PI * 2),
      });
    } else if (bumpers.length < 4 && roll > 0.45) {
      bumpers.push({
        id: `bump_${sector}_${bumpers.length}`,
        x: center.x + rng.range(-18, 18),
        y: center.y + rng.range(-18, 18),
        radius: 18,
        rotation: rng.range(0, Math.PI),
        sides: rng.pick([3, 4, 6]),
        flash: 0,
      });
    }
  });

  // Always add a playful pair of bumpers inside the spacious 2x2 Prism Hall near center
  // (away from laser beam edges so they don't obstruct view!)
  bumpers.push({
    id: `bump_hall_center`,
    x: hallCenter.x,
    y: hallCenter.y,
    radius: 22,
    rotation: Math.PI / 6,
    sides: 6,
    flash: 0,
  });

  // 13. Extra breadcrumb shard near Spawn so first 3 seconds have immediate delight
  const spawnPos = centerOf(spawnCol, spawnRow);
  pickups.push({
    id: 'shard_spawn_lead',
    x: spawnPos.x + (spawnCol === 0 ? 52 : -52),
    y: spawnPos.y,
    kind: 'shard',
    collected: false,
    bobPhase: 0.4,
  });

  // 14. Recursive Fractal background decorations etched onto drafting plate
  const decorations: FractalDecoration[] = [];
  for (let i = 0; i < cols * rows; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const center = centerOf(c, r);
    const isHall = puzzleHallCells.has(cellKey(c, r));
    if (isHall) continue;
    decorations.push({
      x: center.x,
      y: center.y,
      size: rng.range(64, 82),
      rotation: rng.range(0, Math.PI * 2),
      depth: biome === 'koch' ? 2 : 3,
      kind: biome,
      alpha: rng.range(0.08, 0.14),
    });
  }
  // Grand centerpiece fractal inside the 2x2 Prism Hall
  decorations.push({
    x: hallCenter.x,
    y: hallCenter.y,
    size: 168,
    rotation: 0,
    depth: 3,
    kind: biome,
    alpha: 0.16,
  });

  return {
    seed,
    seedCode: seedToCode(seed),
    sector,
    biome,
    biomeName: palette.name,
    cols,
    rows,
    cellSize: CELL_SIZE,
    width,
    height,
    spawn: spawnPos,
    exit: exitPos,
    exitRadius: 34,
    exitOpen: false,
    walls,
    cells,
    prismPuzzles,
    orbPuzzles,
    gravityWells,
    pendulums,
    bumpers,
    pickups,
    secrets,
    decorations,
    warpTarget,
  };
}
