// The tank without the drawing: bots drift, chase the nearest token, eat it and grow for a while.
// Pure state and numbers, so it runs under `node --test` as well as in the page.

export const MAX_TOKENS = 12;
const MAX_DT = 0.05; // a hidden tab comes back with a huge dt; never step further than this
const GROW_SECONDS = 6;
const SINK = 0.04; // tokens sink this fraction of the tank height per second
const FLOOR = 24; // tokens come to rest this far above the bottom, so every word gets eaten eventually
const PASSES = 4; // collision passes per step; a pile of three or more needs a few to settle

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
  word: number; // which word of the prompt this is; -1 for none
}

export interface Bite {
  bot: number;
  word: number;
}

export interface World {
  w: number;
  h: number;
  bots: Bot[];
  tokens: Token[];
}

export const botScale = (b: Bot): number => 1 + 0.35 * b.grow;
// The round collision (and tap) area of a bot: roughly its drawn outline.
export const hitRadius = (b: Bot): number => 0.45 * b.size * botScale(b);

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

export function dropToken(world: World, x: number, y: number, word = -1): void {
  world.tokens.push({ x, y: Math.min(y, world.h - FLOOR), vy: SINK * world.h, word });
  if (world.tokens.length > MAX_TOKENS) world.tokens.shift();
}

function nearest(tokens: Token[], b: Bot): [Token | undefined, number] {
  let food: Token | undefined;
  let best = Infinity;
  for (const tok of tokens) {
    const d = Math.hypot(tok.x - b.x, tok.y - b.y);
    if (d < best) [best, food] = [d, tok];
  }
  return [food, best];
}

// Hitboxes: pushes overlapping bots apart and bounces them off each other. Mass grows with volume, so a bot that
// just ate shoves the others aside.
function collide(bots: Bot[]): void {
  for (let i = 0; i < bots.length; i++) {
    for (let j = i + 1; j < bots.length; j++) {
      const a = bots[i]!;
      const b = bots[j]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const overlap = hitRadius(a) + hitRadius(b) - d;
      if (overlap <= 0) continue;
      // Two bots on the exact same spot have no direction between them: push them apart sideways.
      const [nx, ny] = d > 1e-6 ? [dx / d, dy / d] : [1, 0];
      const ma = botScale(a) ** 3;
      const mb = botScale(b) ** 3;
      a.x -= nx * overlap * (mb / (ma + mb));
      a.y -= ny * overlap * (mb / (ma + mb));
      b.x += nx * overlap * (ma / (ma + mb));
      b.y += ny * overlap * (ma / (ma + mb));
      const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (closing < 0) {
        const impulse = (-1.4 * closing) / (1 / ma + 1 / mb); // restitution 0.4: a soft bump
        a.vx -= (impulse / ma) * nx;
        a.vy -= (impulse / ma) * ny;
        b.vx += (impulse / mb) * nx;
        b.vy += (impulse / mb) * ny;
      }
    }
  }
}

// Advances the tank by dt seconds; returns who ate which word in this step.
export function step(world: World, dt: number, t: number, rand: () => number): Bite[] {
  dt = Math.min(dt, MAX_DT);
  for (const tok of world.tokens) tok.y = Math.min(tok.y + tok.vy * dt, world.h - FLOOR);

  const maxSpeed = 0.35 * Math.max(world.w, world.h);
  const chaseSpeed = 0.25 * Math.max(world.w, world.h);
  for (const b of world.bots) {
    const [food, best] = nearest(world.tokens, b);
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
  }

  for (let pass = 0; pass < PASSES; pass++) collide(world.bots);

  const bites: Bite[] = [];
  world.bots.forEach((b, i) => {
    // The glass: a fast eater would otherwise coast off-screen and grow where nobody sees it.
    const m = 0.4 * b.size;
    if (b.x < m || b.x > world.w - m) [b.x, b.vx] = [clamp(b.x, m, world.w - m), 0];
    if (b.y < m || b.y > world.h - m) [b.y, b.vy] = [clamp(b.y, m, world.h - m), 0];
    b.grow = Math.max(0, b.grow - dt / GROW_SECONDS);

    // A word has a body too. Without it, two equal bots racing to a word on the floor settle shoulder to shoulder
    // with the word in the gap, out of reach of both, and the round never ends.
    const [food, best] = nearest(world.tokens, b);
    if (food && best < hitRadius(b) + 0.1 * b.size) {
      world.tokens = world.tokens.filter((tok) => tok !== food);
      b.grow = 1;
      wander(world, b, t, rand);
      bites.push({ bot: i, word: food.word });
    }
  });
  return bites;
}

// Scales everything to the new tank, so a rotated phone keeps the layout instead of piling bots on one wall.
export function resizeWorld(world: World, w: number, h: number): void {
  const sx = world.w > 0 ? w / world.w : 1; // a tank that started 0 px wide or tall has no layout to keep
  const sy = world.h > 0 ? h / world.h : 1;
  world.w = w;
  world.h = h;
  const m = Math.min(w, h) * 0.12;
  for (const b of world.bots) {
    b.size = botSize(w, h);
    b.x = clamp(b.x * sx, 0, w);
    b.y = clamp(b.y * sy, 0, h);
    b.tx = clamp(b.tx * sx, m, w - m);
    b.ty = clamp(b.ty * sy, m, h - m);
  }
  for (const tok of world.tokens) {
    tok.x = clamp(tok.x * sx, 0, w);
    tok.y *= sy;
    tok.y = Math.min(tok.y, h - FLOOR);
    tok.vy = SINK * h;
  }
}

// The bot under a point, or -1. Later bots are drawn on top, so they win.
export function hitBot(world: World, x: number, y: number): number {
  for (let i = world.bots.length - 1; i >= 0; i--) {
    const b = world.bots[i]!;
    if (Math.hypot(x - b.x, y - b.y) < hitRadius(b)) return i;
  }
  return -1;
}
