import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_TOKENS,
  botScale,
  createWorld,
  dropToken,
  hitBot,
  hitRadius,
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
  for (let i = 1; i <= seconds * 60; i++) ate.push(...step(wd, 1 / 60, i / 60, rand).map((bite) => bite.bot));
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

test('token rests on the floor', () => {
  const wd = world([]);
  dropToken(wd, 500, 700);
  run(wd, 10);
  assert.equal(wd.tokens.length, 1);
  assert.equal(wd.tokens[0]?.y, 800 - 24);
});

test('a bite reports the word', () => {
  const wd = world([bot(100, 400)]);
  dropToken(wd, 300, 400, 3);
  const bites = [];
  for (let i = 1; i <= 300; i++) bites.push(...step(wd, 1 / 60, i / 60, rand));
  assert.deepEqual(bites, [{ bot: 0, word: 3 }]);
});

test('bots never overlap after a step', () => {
  const wd = world([bot(500, 400), bot(505, 400), bot(500, 410)]);
  step(wd, 1 / 60, 1 / 60, rand);
  step(wd, 1 / 60, 2 / 60, rand);
  for (let i = 0; i < 3; i++) {
    for (let j = i + 1; j < 3; j++) {
      const a = wd.bots[i]!;
      const b = wd.bots[j]!;
      const gap = Math.hypot(a.x - b.x, a.y - b.y) - (hitRadius(a) + hitRadius(b));
      assert.ok(gap > -1, `bots ${i} and ${j} overlap by ${-gap}`);
    }
  }
});

test('bots at the same spot still separate', () => {
  const wd = world([bot(500, 400), bot(500, 400)]);
  step(wd, 1 / 60, 1 / 60, rand);
  const [a, b] = wd.bots;
  assert.ok(Math.hypot(a!.x - b!.x, a!.y - b!.y) > 1);
  assert.ok(Number.isFinite(a!.x) && Number.isFinite(b!.y));
});

test('grown bot pushes harder', () => {
  const big = bot(500, 400);
  big.grow = 1;
  const small = bot(530, 400);
  const wd = world([big, small]);
  step(wd, 1 / 60, 1 / 60, rand);
  assert.ok(Math.abs(small.x - 530) > 2 * Math.abs(big.x - 500), `big moved ${big.x - 500}, small ${small.x - 530}`);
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

test('resize keeps the layout', () => {
  const wd = world([bot(500, 400), bot(900, 200)]);
  dropToken(wd, 250, 200, 0);
  resizeWorld(wd, 300, 500);
  assert.deepEqual([wd.bots[0]!.x, wd.bots[0]!.y], [150, 250]);
  assert.deepEqual([wd.bots[1]!.x, wd.bots[1]!.y], [270, 125]);
  assert.equal(wd.tokens[0]!.x, 75);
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

test('a word between two bots on the floor still gets eaten', () => {
  // Two equal bots racing to a word on the floor settle shoulder to shoulder with the word in the gap between them.
  const wd = world([bot(300, 400, 112), bot(700, 400, 112)]);
  dropToken(wd, 500, 790, 0);
  assert.equal(run(wd, 60).length, 1);
});

test('hitBot picks topmost', () => {
  const wd = world([bot(500, 400), bot(510, 400)]);
  assert.equal(hitBot(wd, 505, 400), 1);
  assert.equal(hitBot(wd, 100, 100), -1);
});
