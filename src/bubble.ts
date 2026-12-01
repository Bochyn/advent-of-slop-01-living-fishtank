// Where a speech bubble goes: above the bot, unless that would tuck it under the prompt bar and leaderboard
// (`minTop` is where they end), then below it.
export function bubbleTop(botY: number, half: number, height: number, minTop: number): number {
  const above = botY - half - height - 10;
  return above >= minTop ? above : botY + half + 10;
}
