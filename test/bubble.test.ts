import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bubbleTop } from '../src/bubble.ts';

test('bubble sits above the bot when there is room', () => {
  assert.equal(bubbleTop(500, 50, 32, 200), 500 - 50 - 32 - 10);
});

test('bubble moves below the bot instead of under the HUD', () => {
  // A bot at y=230 with a 50 px half height would put its bubble at y=138, under a HUD that ends at 200.
  assert.equal(bubbleTop(230, 50, 32, 200), 230 + 50 + 10);
});
