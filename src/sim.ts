// The tank without the drawing: bots drift, chase the nearest token, eat it and grow for a while.
// Pure state and numbers, so it runs under `node --test` as well as in the page.

export const MAX_TOKENS = 12;
const MAX_DT = 0.05; // a hidden tab comes back with a huge dt; never step further than this
const GROW_SECONDS = 6;
const SINK = 0.04; // tokens sink this fraction of the tank height per second

export interface Bot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  next: number; // time to pick a new wander target
  size: number;
  grow: number; // 1 right after eating, fades to 0
  ph: number; // phase for bobbing and blinking
}

export interface Token {
  x: number;
  y: number;
  vy: number;
}

export interface World {
  w: number;
  h: number;
  bots: Bot[];
  tokens: Token[];
}

export const botScale = (b: Bot): number => 1 + 0.35 * b.grow;

const botSize = (w: number, h: number): number => Math.max(48, Math.min(120, Math.min(w, h) * 0.14));
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

function wander(world: World, b: Bot, t: number, rand: () => number): void {
  const m = Math.min(world.w, world.h) * 0.12;
  b.tx = m + rand() * (world.w - 2 * m);
  b.ty = m + rand() * (world.h - 2 * m);
  b.next = t + 3 + rand() * 5;
}

export function createWorld(w: number, h: number, count: number, rand: () => number): World {
  const world: World = { w, h, bots: [], tokens: [] };
  for (let i = 0; i < count; i++) {
    const b: Bot = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, next: 0, size: botSize(w, h), grow: 0, ph: rand() * Math.PI * 2 };
    wander(world, b, 0, rand);
    b.x = b.tx;
    b.y = b.ty;
    b.next = rand() * 3;
    world.bots.push(b);
  }
  return world;
}

export function dropToken(world: World, x: number, y: number): void {
  world.tokens.push({ x, y, vy: SINK * world.h });
  if (world.tokens.length > MAX_TOKENS) world.tokens.shift();
}

// Advances the tank by dt seconds; returns the indices of bots that ate a token in this step.
export function step(world: World, dt: number, t: number, rand: () => number): number[] {
  dt = Math.min(dt, MAX_DT);
  for (const tok of world.tokens) tok.y += tok.vy * dt;
  world.tokens = world.tokens.filter((tok) => tok.y <= world.h + 20);

  const maxSpeed = 0.35 * Math.max(world.w, world.h);
  const chaseSpeed = 0.25 * Math.max(world.w, world.h);
  const ate: number[] = [];
  world.bots.forEach((b, i) => {
    let food: Token | undefined;
    let best = Infinity;
    for (const tok of world.tokens) {
      const d = Math.hypot(tok.x - b.x, tok.y - b.y);
      if (d < best) [best, food] = [d, tok];
    }
    if (food) {
      // Steer straight at the token at a set speed. A spring here would trail a sinking token by c*v/k pixels
      // and never close in. The wander target stays untouched, so losers swim back to their own spot.
      const d = best || 1;
      const turn = Math.min(1, 3 * dt);
      b.vx += (((food.x - b.x) / d) * chaseSpeed - b.vx) * turn;
      b.vy += (((food.y - b.y) / d) * chaseSpeed - b.vy) * turn;
    } else {
      // Wandering: a lazy damped spring toward the current target.
      if (t >= b.next) wander(world, b, t, rand);
      b.vx += ((b.tx - b.x) * 0.35 - b.vx * 0.7) * dt;
      b.vy += ((b.ty - b.y) * 0.35 - b.vy * 0.7) * dt;
    }
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > maxSpeed) [b.vx, b.vy] = [(b.vx / speed) * maxSpeed, (b.vy / speed) * maxSpeed];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    // The glass: a fast eater would otherwise coast off-screen and grow where nobody sees it.
    const m = 0.4 * b.size;
    if (b.x < m || b.x > world.w - m) [b.x, b.vx] = [clamp(b.x, m, world.w - m), 0];
    if (b.y < m || b.y > world.h - m) [b.y, b.vy] = [clamp(b.y, m, world.h - m), 0];
    b.grow = Math.max(0, b.grow - dt / GROW_SECONDS);

    if (food && best < 0.4 * b.size * botScale(b)) {
      world.tokens = world.tokens.filter((tok) => tok !== food);
      b.grow = 1;
      wander(world, b, t, rand);
      ate.push(i);
    }
  });
  return ate;
}

export function resizeWorld(world: World, w: number, h: number): void {
  world.w = w;
  world.h = h;
  const m = Math.min(w, h) * 0.12;
  for (const b of world.bots) {
    b.size = botSize(w, h);
    b.x = clamp(b.x, 0, w);
    b.y = clamp(b.y, 0, h);
    b.tx = clamp(b.tx, m, w - m);
    b.ty = clamp(b.ty, m, h - m);
  }
  for (const tok of world.tokens) {
    tok.x = clamp(tok.x, 0, w);
    tok.y = Math.min(tok.y, h);
    tok.vy = SINK * h;
  }
}

// The bot under a point, or -1. Later bots are drawn on top, so they win.
export function hitBot(world: World, x: number, y: number): number {
  for (let i = world.bots.length - 1; i >= 0; i--) {
    const b = world.bots[i]!;
    if (Math.hypot(x - b.x, y - b.y) < 0.45 * b.size * botScale(b)) return i;
  }
  return -1;
}
