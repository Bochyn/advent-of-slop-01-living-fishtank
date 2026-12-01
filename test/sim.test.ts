import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_TOKENS,
  botScale,
  createWorld,
  dropToken,
  hitBot,
  resizeWorld,
  step,
  type Bot,
  type World,
} from '../src/sim.ts';

const rand = () => 0.5;

function bot(x: number, y: number, size = 80): Bot {
  return { x, y, vx: 0, vy: 0, tx: x, ty: y, next: Infinity, size, grow: 0, ph: 0 };
}

function world(bots: Bot[], w = 1000, h = 800): World {
  return { w, h, bots, tokens: [] };
}

// Runs the world at 60 fps and returns every bot index that ate.
function run(wd: World, seconds: number): number[] {
  const ate: number[] = [];
  for (let i = 1; i <= seconds * 60; i++) ate.push(...step(wd, 1 / 60, i / 60, rand));
  return ate;
}

test('createWorld places bots inside the tank', () => {
  const wd = createWorld(1000, 800, 6, Math.random);
  assert.equal(wd.bots.length, 6);
  for (const b of wd.bots) {
    assert.ok(b.x >= 0 && b.x <= 1000 && b.y >= 0 && b.y <= 800);
  }
});

test('bot swims to a token and eats it', () => {
  const wd = world([bot(100, 400)]);
  dropToken(wd, 400, 400);
  assert.deepEqual(run(wd, 5), [0]);
  assert.equal(wd.tokens.length, 0);
});

test('nearest bot eats', () => {
  const wd = world([bot(300, 400), bot(800, 400)]);
  dropToken(wd, 350, 400);
  assert.deepEqual(run(wd, 5), [0]);
  assert.equal(wd.bots[1]?.grow, 0);
});

test('growth fades to 0 within 7 s', () => {
  const b = bot(500, 400);
  b.grow = 1;
  assert.equal(botScale(b), 1.35);
  run(world([b]), 7);
  assert.equal(b.grow, 0);
  assert.equal(botScale(b), 1);
});

test('missed token sinks out', () => {
  const wd = world([]);
  dropToken(wd, 500, 790);
  run(wd, 2);
  assert.equal(wd.tokens.length, 0);
});

test('long dt does not teleport', () => {
  const wd = world([bot(100, 400)]);
  dropToken(wd, 900, 400);
  step(wd, 5, 5, rand);
  const b = wd.bots[0]!;
  assert.ok(Math.hypot(b.x - 100, b.y - 400) < 50, `moved to ${b.x},${b.y}`);
});

test('resize keeps bots inside', () => {
  const wd = world([bot(900, 700), bot(50, 750)]);
  dropToken(wd, 950, 600);
  resizeWorld(wd, 300, 500);
  for (const b of wd.bots) {
    assert.ok(b.x >= 0 && b.x <= 300 && b.y >= 0 && b.y <= 500, `bot at ${b.x},${b.y}`);
    assert.ok(b.tx >= 0 && b.tx <= 300 && b.ty >= 0 && b.ty <= 500, `target at ${b.tx},${b.ty}`);
  }
  for (const t of wd.tokens) assert.ok(t.x >= 0 && t.x <= 300 && t.y <= 500);
});

test('token cap drops oldest', () => {
  const wd = world([]);
  for (let i = 0; i <= MAX_TOKENS; i++) dropToken(wd, i * 10, 100);
  assert.equal(MAX_TOKENS, 12);
  assert.equal(wd.tokens.length, MAX_TOKENS);
  assert.equal(wd.tokens[0]?.x, 10);
});

test('bots never leave the tank while chasing', () => {
  // A phone, with tokens dropped at the very bottom: the eater must not coast off-screen.
  const wd = world([bot(40, 100), bot(340, 700)], 390, 844);
  dropToken(wd, 360, 835);
  dropToken(wd, 380, 840);
  for (let i = 1; i <= 6 * 60; i++) {
    step(wd, 1 / 60, i / 60, rand);
    for (const b of wd.bots) {
      const m = 0.4 * b.size;
      assert.ok(b.x >= m && b.x <= 390 - m && b.y >= m && b.y <= 844 - m, `step ${i}: bot at ${b.x},${b.y}`);
    }
  }
});

test('losers return to their own target after a token is eaten', () => {
  const wd = world([bot(300, 400), bot(50, 400)]);
  dropToken(wd, 350, 400);
  run(wd, 8);
  const loser = wd.bots[1]!;
  assert.ok(Math.hypot(loser.x - 50, loser.y - 400) < 40, `loser at ${loser.x},${loser.y}`);
});

test('hitBot picks topmost', () => {
  const wd = world([bot(500, 400), bot(510, 400)]);
  assert.equal(hitBot(wd, 505, 400), 1);
  assert.equal(hitBot(wd, 100, 100), -1);
});
