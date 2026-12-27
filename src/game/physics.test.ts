import test from 'node:test';
import assert from 'node:assert/strict';
import {
  circleVsSegment,
  resolveCircleWallCollision,
  computeGravityForce,
  canTriggerBumperChain,
  updatePendulum,
} from './physics';
import { WallSegment } from './types';

test('circleVsSegment detects collision and returns unit normal', () => {
  const hit = circleVsSegment(50, 18, 16, 0, 0, 100, 0, 7);
  assert.equal(hit.hit, true);
  assert.ok(hit.penetration > 0);
  assert.ok(Math.abs(hit.ny - 1) < 1e-4);

  const miss = circleVsSegment(50, 50, 16, 0, 0, 100, 0, 7);
  assert.equal(miss.hit, false);
});

test('resolveCircleWallCollision pushes entity out and reflects inward velocity', () => {
  const wall: WallSegment = {
    id: 'w1',
    x1: 0,
    y1: 0,
    x2: 200,
    y2: 0,
    thickness: 14,
    kind: 'solid',
    broken: false,
    revealed: true,
    openProgress: 0,
  };
  const entity = { x: 100, y: 15, vx: 40, vy: -100, radius: 16 };
  const hit = resolveCircleWallCollision(entity, wall, 0.5);
  assert.equal(hit.hit, true);
  assert.ok(entity.y >= 22.9, `expected pushed out >= 23, got ${entity.y}`);
  assert.ok(entity.vy > 0, `expected upward bounce velocity, got ${entity.vy}`);
});

test('computeGravityForce pulls toward positive well and pushes from negative repulsor', () => {
  const pull = computeGravityForce(50, 0, [
    { id: 'g1', x: 0, y: 0, radius: 100, strength: 200, phase: 0 },
  ]);
  assert.ok(pull.x < 0, 'positive well should pull toward origin');

  const repel = computeGravityForce(50, 0, [
    { id: 'g2', x: 0, y: 0, radius: 100, strength: -200, phase: 0 },
  ]);
  assert.ok(repel.x > 0, 'negative well should repel away from origin');

  const outside = computeGravityForce(150, 0, [
    { id: 'g3', x: 0, y: 0, radius: 100, strength: 200, phase: 0 },
  ]);
  assert.equal(outside.x, 0);
  assert.equal(outside.y, 0);
});

test('canTriggerBumperChain triggers on 4 hits inside window', () => {
  assert.equal(canTriggerBumperChain([1.0, 1.4, 1.9], 2.0, 2.5), false);
  assert.equal(canTriggerBumperChain([0.1, 1.0, 1.5, 2.0, 2.4], 2.5, 2.5), true);
  assert.equal(canTriggerBumperChain([0.1, 0.5, 3.0, 3.5, 4.0], 4.2, 2.5), false);
});

test('updatePendulum oscillates bob position cleanly around pivot', () => {
  const p = {
    id: 'p1',
    pivotX: 100,
    pivotY: 100,
    length: 80,
    bobRadius: 12,
    maxAngle: 0.7,
    baseAngle: Math.PI / 2,
    speed: 2,
    phase: 0,
    currentAngle: Math.PI / 2,
    bobX: 100,
    bobY: 180,
  };
  updatePendulum(p, 0.4);
  assert.ok(Math.abs(Math.hypot(p.bobX - 100, p.bobY - 100) - 80) < 0.01);
  assert.notEqual(p.bobX, 100);
});
