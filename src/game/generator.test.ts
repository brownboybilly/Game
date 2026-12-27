import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMazeLevel, CELL_SIZE } from './generator';
import { solvePrismBeam } from './physics';

test('generator is deterministic for identical seeds', () => {
  const a = generateMazeLevel(424242, 1);
  const b = generateMazeLevel(424242, 1);
  assert.equal(a.seedCode, b.seedCode);
  assert.equal(a.walls.length, b.walls.length);
  assert.deepEqual(a.spawn, b.spawn);
  assert.deepEqual(a.exit, b.exit);
  assert.deepEqual(
    a.secrets.map((s) => `${s.col},${s.row}`),
    b.secrets.map((s) => `${s.col},${s.row}`)
  );
});

test('different seeds generate shifting layouts and secret paths', () => {
  const secretSigs = new Set<string>();
  const exitSigs = new Set<string>();
  for (let i = 1; i <= 10; i++) {
    const lvl = generateMazeLevel(i * 9973, 1);
    secretSigs.add(lvl.secrets.map((s) => `${s.col},${s.row}`).join('|'));
    exitSigs.add(`${lvl.exit.x},${lvl.exit.y}`);
  }
  assert.ok(secretSigs.size >= 5, `expected diverse secret placements, got ${secretSigs.size}`);
});

test('exit and all puzzles are reachable without breaking secret walls across 20 seeds', () => {
  for (let sector = 1; sector <= 4; sector++) {
    for (let s = 1; s <= 5; s++) {
      const lvl = generateMazeLevel(sector * 10000 + s * 313, sector);
      // Build cell adjacency from wall segments (excluding unbroken solid/secret walls)
      const wallSet = new Set(lvl.walls.map((w) => w.id));
      const colOf = (x: number) => Math.floor(x / CELL_SIZE);
      const rowOf = (y: number) => Math.floor(y / CELL_SIZE);

      const start = `${colOf(lvl.spawn.x)},${rowOf(lvl.spawn.y)}`;
      const visited = new Set<string>([start]);
      const queue: Array<[number, number]> = [[colOf(lvl.spawn.x), rowOf(lvl.spawn.y)]];

      const edgeId = (c1: number, r1: number, c2: number, r2: number) =>
        r1 < r2 || (r1 === r2 && c1 < c2) ? `w_${c1},${r1}-${c2},${r2}` : `w_${c2},${r2}-${c1},${r1}`;

      while (queue.length > 0) {
        const [c, r] = queue.shift()!;
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = c + dc;
          const nr = r + dr;
          if (nc < 0 || nr < 0 || nc >= lvl.cols || nr >= lvl.rows) continue;
          const wid = edgeId(c, r, nc, nr);
          // Wall present (solid OR secret) blocks main path
          if (wallSet.has(wid)) continue;
          const k = `${nc},${nr}`;
          if (!visited.has(k)) {
            visited.add(k);
            queue.push([nc, nr]);
          }
        }
      }

      const exitKey = `${colOf(lvl.exit.x)},${rowOf(lvl.exit.y)}`;
      assert.ok(visited.has(exitKey), `Exit unreachable on sector ${sector} seed ${lvl.seed}`);
      for (const p of lvl.prismPuzzles) {
        const pk = `${colOf(p.roomCenter.x)},${rowOf(p.roomCenter.y)}`;
        assert.ok(visited.has(pk), `Prism hall unreachable on sector ${sector} seed ${lvl.seed}`);
      }
      for (const op of lvl.orbPuzzles) {
        const ok = `${colOf(op.roomCenter.x)},${rowOf(op.roomCenter.y)}`;
        assert.ok(visited.has(ok), `Orb puzzle unreachable on sector ${sector} seed ${lvl.seed}`);
      }
      assert.ok(lvl.secrets.length >= 2, `Expected at least 2 secret alcoves, got ${lvl.secrets.length}`);
    }
  }
});

test('generated prism puzzle is solvable when mirrors match targetAngle', () => {
  for (let sector = 1; sector <= 3; sector++) {
    const lvl = generateMazeLevel(55511 + sector * 97, sector);
    const puzzle = lvl.prismPuzzles[0];
    assert.ok(puzzle, 'expected prism puzzle');
    // Unsolved initially
    const initialHit = solvePrismBeam(puzzle, lvl.walls);
    assert.equal(initialHit, false, 'prism puzzle should start unsolved');

    // Align mirrors to targetAngle
    for (const m of puzzle.mirrors) {
      m.angle = m.targetAngle;
    }
    const solvedHit = solvePrismBeam(puzzle, lvl.walls);
    assert.equal(solvedHit, true, `prism puzzle should solve cleanly on sector ${sector}`);
  }
});
