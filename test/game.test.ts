import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_TOKENS } from '../src/sim.ts';
import { PROMPTS, createGame, isComplete, nextPrompt, nextWord, ranking, roundWinner, scoreWord, words } from '../src/game.ts';

test('words drop in prompt order then stop', () => {
  const g = createGame(6);
  const n = PROMPTS[0]!.split(' ').length;
  const dropped: (number | null)[] = [];
  for (let i = 0; i <= n; i++) dropped.push(nextWord(g));
  assert.deepEqual(dropped, [...Array.from({ length: n }, (_, i) => i), null]);
  assert.deepEqual(words(g), PROMPTS[0]!.split(' '));
});

test('a word scores once', () => {
  const g = createGame(6);
  assert.equal(scoreWord(g, 0, 2), true);
  assert.equal(scoreWord(g, 0, 3), false);
  assert.equal(scoreWord(g, -1, 3), false);
  assert.equal(scoreWord(g, 99, 3), false);
  assert.deepEqual(g.scores, [0, 0, 1, 0, 0, 0]);
  assert.equal(g.owners[0], 2);
});

test('round completes when every word is eaten', () => {
  const g = createGame(6);
  const n = words(g).length;
  for (let i = 0; i < n - 1; i++) scoreWord(g, i, 1);
  assert.equal(isComplete(g), false);
  scoreWord(g, n - 1, 4);
  assert.equal(isComplete(g), true);
});

test('round winner has most words, tie goes to the earlier word', () => {
  const g = createGame(6);
  // words: 0 -> bot 5, 1 -> bot 2, 2 -> bot 2, 3 -> bot 5, rest -> one each for bots 0, 1, 3, 4...
  scoreWord(g, 0, 5);
  scoreWord(g, 1, 2);
  scoreWord(g, 2, 2);
  scoreWord(g, 3, 5);
  assert.equal(roundWinner(g), 5); // 5 and 2 both have two; 5 ate word 0 first
  scoreWord(g, 4, 2);
  assert.equal(roundWinner(g), 2);
});

test('next prompt keeps total scores', () => {
  const g = createGame(6);
  for (let i = 0; i < words(g).length; i++) scoreWord(g, i, 3);
  const total = g.scores[3];
  nextPrompt(g);
  assert.deepEqual(words(g), PROMPTS[1]!.split(' '));
  assert.equal(isComplete(g), false);
  assert.equal(nextWord(g), 0);
  assert.equal(g.scores[3], total);
  assert.deepEqual(g.round, [0, 0, 0, 0, 0, 0]);
});

test('prompts loop after the last one', () => {
  const g = createGame(6);
  for (let i = 0; i < PROMPTS.length; i++) nextPrompt(g);
  assert.deepEqual(words(g), PROMPTS[0]!.split(' '));
});

test('ranking sorts by score then bot order', () => {
  const g = createGame(4);
  scoreWord(g, 0, 2);
  scoreWord(g, 1, 2);
  scoreWord(g, 2, 3);
  assert.deepEqual(ranking(g), [2, 3, 0, 1]);
});

test('every prompt fits in the tank', () => {
  // A prompt longer than the token cap would push a word out and the round could never finish.
  for (const p of PROMPTS) assert.ok(p.split(' ').length <= MAX_TOKENS, p);
});
