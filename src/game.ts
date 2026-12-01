// The game on top of the tank: each tap drops the next word of a prompt, the first bot to eat a word scores it,
// and when the prompt is fully eaten the round's top eater answers. Pure state, tested under `node --test`.

export const PROMPTS = [
  'build me a living fishtank for advent of slop',
  'fix the bug but touch nothing else',
  'make it pop but keep it minimal',
  'ship it on friday at five pm',
  'explain this regex like i am five',
  'write tests for the tests',
];

export interface Game {
  prompt: number;
  dropped: number; // words of this prompt already dropped into the tank
  owners: (number | null)[]; // which bot ate each word
  scores: number[]; // words eaten in total, per bot
  round: number[]; // words eaten in this prompt, per bot
}

export const words = (g: Game): string[] => (PROMPTS[g.prompt] ?? '').split(' ');

export function createGame(bots: number): Game {
  const g: Game = { prompt: 0, dropped: 0, owners: [], scores: Array(bots).fill(0), round: Array(bots).fill(0) };
  g.owners = words(g).map(() => null);
  return g;
}

// The index of the next word to drop, or null when the whole prompt is already in the tank.
export function nextWord(g: Game): number | null {
  return g.dropped < g.owners.length ? g.dropped++ : null;
}

// Gives a word to the bot that ate it. False when the word is unknown or already taken.
export function scoreWord(g: Game, word: number, bot: number): boolean {
  if (word < 0 || word >= g.owners.length || g.owners[word] !== null) return false;
  g.owners[word] = bot;
  g.scores[bot] = (g.scores[bot] ?? 0) + 1;
  g.round[bot] = (g.round[bot] ?? 0) + 1;
  return true;
}

export const isComplete = (g: Game): boolean => g.owners.every((o) => o !== null);

// Most words this round; on a tie, the bot that ate the earliest word of the prompt.
export function roundWinner(g: Game): number {
  const top = Math.max(...g.round);
  return g.owners.find((o) => o !== null && g.round[o] === top) ?? 0;
}

export function nextPrompt(g: Game): void {
  g.prompt = (g.prompt + 1) % PROMPTS.length;
  g.dropped = 0;
  g.owners = words(g).map(() => null);
  g.round.fill(0);
}

// Bot indices, best first; equal scores keep the bots' order.
export function ranking(g: Game): number[] {
  return g.scores.map((_, i) => i).sort((a, b) => (g.scores[b] ?? 0) - (g.scores[a] ?? 0) || a - b);
}
