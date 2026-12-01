// Living fishtank: AI assistants drift through Matrix rain. A tap drops the next word of a prompt; the first bot
// to eat it scores. Tap a bot to hear it.
import { BOTS, loadImages } from './bots';
import { bubbleTop } from './bubble';
import { createGame, isComplete, nextPrompt, nextWord, ranking, roundWinner, scoreWord, words } from './game';
import { createRain } from './rain';
import { botScale, createWorld, dropToken, hitBot, resizeWorld, step } from './sim';

const app = document.querySelector<HTMLElement>('#app');
const hint = document.querySelector<HTMLElement>('#hint');
const promptEl = document.querySelector<HTMLElement>('#prompt');
const boardEl = document.querySelector<HTMLElement>('#board');
if (app === null || hint === null || promptEl === null || boardEl === null) {
  throw new Error('Missing #app, #hint, #prompt or #board in index.html');
}
const canvas = document.createElement('canvas');
app.append(canvas);
const ctx = canvas.getContext('2d');
if (ctx === null) throw new Error('Canvas 2D is not available');

const rain = createRain();
const world = createWorld(innerWidth, innerHeight, BOTS.length, Math.random);
const game = createGame(BOTS.length);
let roundEndsAt: number | null = null;
let dpr = 1;

function fit(): void {
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  resizeWorld(world, innerWidth, innerHeight);
  rain.resize(innerWidth, innerHeight, dpr);
}
addEventListener('resize', fit);
fit();

const hideHint = (): void => hint.classList.add('gone');
setTimeout(hideHint, 10_000);

interface Pop {
  x: number;
  y: number;
  age: number;
  text: string;
  color: string;
}
const pops: Pop[] = [];
let bubble: { bot: number; text: string; until: number } | null = null;
const blinkAt = BOTS.map(() => 1 + Math.random() * 4);
const now = (): number => performance.now() / 1000;

function el(tag: string, text: string, className = '', color = ''): HTMLElement {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  if (color) node.style.color = color;
  return node;
}

// The prompt bar (eaten words in the eater's color, the next word underlined) and the leaderboard.
function renderHud(): void {
  const parts: Node[] = [document.createTextNode('> ')];
  words(game).forEach((word, i) => {
    const owner = game.owners[i];
    const def = owner === null || owner === undefined ? undefined : BOTS[owner];
    const state = def ? '' : i < game.dropped ? 'falling' : i === game.dropped ? 'next' : 'todo';
    parts.push(el('span', word, state, def?.color), document.createTextNode(' '));
  });
  const winner = isComplete(game) ? BOTS[roundWinner(game)] : undefined;
  if (winner) parts.push(el('span', `✓ ${winner.name}`, 'win', winner.color));
  promptEl!.replaceChildren(...parts);

  boardEl!.replaceChildren(
    ...ranking(game).map((i, rank) => {
      const def = BOTS[i];
      const score = game.scores[i] ?? 0;
      const row = el('li', '', rank === 0 && score > 0 ? 'lead' : '');
      const dot = el('i', '', 'dot');
      dot.style.background = def?.color ?? '#fff';
      row.append(dot, el('span', def?.name ?? ''), el('b', String(score)));
      return row;
    }),
  );
}
renderHud();

canvas.addEventListener('pointerdown', (e) => {
  hideHint();
  const i = hitBot(world, e.clientX, e.clientY);
  const lines = BOTS[i]?.lines;
  if (lines && roundEndsAt === null) {
    // While the round's winner is answering, taps on bots do not talk over it.
    bubble = { bot: i, text: lines[Math.floor(Math.random() * lines.length)] ?? '', until: now() + 3 };
    return;
  }
  const word = nextWord(game); // null once the whole prompt is in the tank
  if (word === null) return;
  dropToken(world, e.clientX, e.clientY, word);
  renderHud();
});

// Feeds the game with this frame's bites; ends the round when the prompt is fully eaten.
function scoreBites(bites: { bot: number; word: number }[], t: number): void {
  for (const { bot, word } of bites) {
    const b = world.bots[bot];
    const def = BOTS[bot];
    if (!b || !def || !scoreWord(game, word, bot)) continue;
    pops.push({ x: b.x, y: b.y - b.size * 0.7, age: 0, text: `+1 ${def.name}`, color: def.color });
    renderHud();
    if (isComplete(game) && roundEndsAt === null) {
      const w = roundWinner(game);
      const answers = BOTS[w]?.answers ?? [];
      bubble = { bot: w, text: answers[game.prompt % answers.length] ?? '', until: t + 4 };
      roundEndsAt = t + 4.5;
    }
  }
  if (roundEndsAt !== null && t > roundEndsAt) {
    roundEndsAt = null;
    nextPrompt(game);
    renderHud();
  }
}

const mono = 'ui-monospace, SFMono-Regular, Menlo, monospace';

// Falling words: glowing text with a soft halo.
function drawTokens(c: CanvasRenderingContext2D, t: number): void {
  const ws = words(game);
  c.font = `700 16px ${mono}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const tk of world.tokens) {
    const r = 30 + Math.sin(t * 6 + tk.x) * 4;
    const g = c.createRadialGradient(tk.x, tk.y, 0, tk.x, tk.y, r);
    g.addColorStop(0, 'rgba(90, 255, 150, 0.35)');
    g.addColorStop(1, 'rgba(0, 255, 100, 0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(tk.x, tk.y, r, 0, Math.PI * 2);
    c.fill();
    c.shadowColor = '#2bff7a';
    c.shadowBlur = 10;
    c.fillStyle = '#eafff0';
    c.fillText(ws[tk.word] ?? '•', tk.x, tk.y);
    c.shadowBlur = 0;
  }
  c.textBaseline = 'alphabetic';
}

function drawBots(c: CanvasRenderingContext2D, t: number, open: HTMLImageElement[], closed: HTMLImageElement[]): void {
  world.bots.forEach((b, i) => {
    const def = BOTS[i];
    const img = (t > (blinkAt[i] ?? 0) ? closed[i] : open[i]) ?? open[i];
    if (def === undefined || img === undefined) return;
    if (t > (blinkAt[i] ?? 0) + 0.14) blinkAt[i] = t + 2.5 + Math.random() * 4;
    const s = b.size * botScale(b);
    let x = b.x;
    let y = b.y + Math.sin(t * 1.3 + b.ph) * s * 0.05;
    c.save();
    if (def.pixel) {
      // Claude moves like an old game sprite: snapped to an 8 px grid, no tilt, no squash.
      x = Math.round(x / 8) * 8;
      y = Math.round(y / 8) * 8;
      c.translate(x, y);
    } else {
      const squash = 1 + 0.05 * Math.sin(t * 3 + b.ph);
      c.translate(x, y);
      c.rotate(Math.max(-0.3, Math.min(0.3, b.vx * 0.002)));
      c.scale(squash, 2 - squash);
    }
    c.drawImage(img, -s / 2, -s / 2, s, s);
    c.restore();
  });
}

function drawPops(c: CanvasRenderingContext2D, dt: number): void {
  c.font = `600 14px ${mono}`;
  c.textAlign = 'center';
  for (const p of pops) {
    p.age += dt;
    c.globalAlpha = Math.max(0, 1 - p.age / 1.2);
    c.fillStyle = p.color;
    c.fillText(p.text, p.x, p.y - p.age * 30);
  }
  c.globalAlpha = 1;
  while (pops.length > 0 && (pops[0]?.age ?? 0) > 1.2) pops.shift();
}

function drawBubble(c: CanvasRenderingContext2D, t: number): void {
  if (bubble === null) return;
  const b = world.bots[bubble.bot];
  if (b === undefined || t > bubble.until) {
    bubble = null;
    return;
  }
  c.font = `600 14px ${mono}`;
  const w = c.measureText(bubble.text).width + 24;
  const h = 32;
  const half = (b.size * botScale(b)) / 2;
  const bx = Math.max(8, Math.min(world.w - w - 8, b.x - w / 2));
  // The HUD is HTML on top of the canvas, so a bubble drawn under it would be hidden.
  const hud = Math.max(promptEl!.getBoundingClientRect().bottom, boardEl!.getBoundingClientRect().bottom);
  const by = bubbleTop(b.y, half, h, hud + 8);
  c.fillStyle = 'rgba(0, 14, 5, 0.9)';
  c.strokeStyle = '#2bd96b';
  c.lineWidth = 1.5;
  c.beginPath();
  c.roundRect(bx, by, w, h, 8);
  c.fill();
  c.stroke();
  c.fillStyle = '#c8ffd8';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(bubble.text, bx + w / 2, by + h / 2 + 1);
  c.textBaseline = 'alphabetic';
}

async function start(c: CanvasRenderingContext2D): Promise<void> {
  const [open, closed] = await Promise.all([loadImages(BOTS.map((b) => b.open)), loadImages(BOTS.map((b) => b.closed))]);
  let last = performance.now();
  const frame = (ms: number): void => {
    requestAnimationFrame(frame); // first, so one bad frame cannot stop the tank for good
    const t = ms / 1000;
    const dt = Math.min(0.05, (ms - last) / 1000);
    last = ms;
    scoreBites(step(world, dt, t, Math.random), t);
    c.setTransform(1, 0, 0, 1, 0, 0);
    const lights = [
      ...world.bots.map((b) => ({ x: b.x, y: b.y, r: b.size * botScale(b) * 0.85 })),
      ...world.tokens.map((tk) => ({ x: tk.x, y: tk.y, r: 40 })),
    ];
    rain.draw(c, dt, lights);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawTokens(c, t);
    drawBots(c, t, open, closed);
    drawPops(c, dt);
    drawBubble(c, t);
  };
  requestAnimationFrame(frame);
}

void start(ctx);
