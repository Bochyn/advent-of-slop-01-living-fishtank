// The six residents: flat SVG on a 100x100 box, with eyes open and closed (for blinking), and what they say
// when tapped.

export interface BotDef {
  name: string;
  color: string; // for its words in the prompt bar and its row on the leaderboard
  open: string;
  closed: string;
  lines: string[]; // when tapped
  answers: string[]; // when it wins a prompt; picked by prompt number, not at random
  pixel?: boolean; // moves in pixel steps instead of gliding
}

const fur = 'stroke-dasharray="0.5 3.5" stroke-linecap="round" stroke-width="3.5"';

function claude(eyes: string): string {
  const c = '#D77857';
  return `<g shape-rendering="crispEdges" transform="translate(0 -9)" fill="${c}">
    <rect x="16.7" y="20.6" width="66.7" height="62"/><rect x="5.5" y="52" width="89" height="15.6"/>
    <rect x="22.6" y="82" width="5" height="16.5"/><rect x="33.4" y="82" width="5" height="16.5"/>
    <rect x="61.4" y="82" width="5" height="16.5"/><rect x="71.7" y="82" width="5" height="16.5"/>${eyes}</g>`;
}

function openBot(eyes: string): string {
  return `<rect x="8" y="8" width="84" height="84" rx="22" fill="#CDBAF2"/>${eyes}`;
}

function muse(eyes: string): string {
  return `<path d="M18 94 C10 60 20 14 50 12 C80 14 90 60 82 94 Z" fill="#EFEAE2" stroke="#D9D1C4" ${fur}/>
    <ellipse cx="88" cy="48" rx="7" ry="11" fill="#EFEAE2" transform="rotate(25 88 48)"/>
    <ellipse cx="50" cy="52" rx="21" ry="18" fill="#FBF8F3"/>${eyes}
    <ellipse cx="36" cy="58" rx="5" ry="3" fill="#F4B3AA" opacity=".8"/>
    <ellipse cx="64" cy="58" rx="5" ry="3" fill="#F4B3AA" opacity=".8"/>
    <path d="M45 58 Q50 62 55 58" stroke="#2a2a2a" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
}

function grokBot(eyes: string): string {
  return `<defs><linearGradient id="g" x1="0.2" y1="0.1" x2="0.8" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#d6d6d6"/><stop offset="1" stop-color="#8d8d93"/>
    </linearGradient></defs>
    <path d="M8 58 C8 30 40 12 66 12 C86 12 96 28 95 50 L94 78 C94 90 86 95 74 95 L22 95 C12 95 8 88 8 78 Z"
      fill="url(#g)" stroke="#6f73ff" stroke-opacity=".55" stroke-width="2"/>${eyes}`;
}

const dots = `<path d="M50 90 C20 68 6 52 8 33 C10 17 24 9 36 11 C44 12 48 17 50 23 C52 17 56 12 64 11 C76 9 90 17 92 33
    C94 52 80 68 50 90 Z" fill="#B862E3" stroke="#9A45C8" ${fur}/>
  <circle cx="36" cy="45" r="9" fill="#111"/><circle cx="64" cy="45" r="9" fill="#111"/>
  <path d="M45 44 Q50 40 55 44" stroke="#111" stroke-width="2.2" fill="none"/>`;

function openClaw(eyes: string): string {
  return `<path d="M40 24 Q34 10 26 8 M60 24 Q66 10 74 8" stroke="#C9573F" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="15" cy="55" rx="8" ry="12" fill="#C9573F" transform="rotate(-28 15 55)"/>
    <ellipse cx="85" cy="55" rx="8" ry="12" fill="#C9573F" transform="rotate(28 85 55)"/>
    <rect x="39" y="76" width="7" height="16" rx="2" fill="#B44A34"/><rect x="54" y="76" width="7" height="16" rx="2" fill="#B44A34"/>
    <ellipse cx="50" cy="52" rx="31" ry="31" fill="#C9573F"/>${eyes}`;
}

const lid = (d: string, w = 3, color = '#111') =>
  `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;

export const BOTS: BotDef[] = [
  {
    name: 'Claude',
    color: '#D77857',
    answers: ["Done! I also refactored the ocean.", "Shipped. Plus 46 small extras.", "Minimal version: 900 lines."],
    pixel: true,
    open: claude('<rect x="28.4" y="36.8" width="5" height="14.7" fill="#000"/><rect x="66.7" y="36.8" width="5" height="14.7" fill="#000"/>'),
    closed: claude('<rect x="26.4" y="46" width="9" height="3" fill="#000"/><rect x="64.7" y="46" width="9" height="3" fill="#000"/>'),
    lines: ["You're absolutely right!", 'Let me think step by step...', 'Small change: 47 files.', 'Should I write tests too?'],
  },
  {
    name: 'OpenBot',
    color: '#CDBAF2',
    answers: ["Merged while you were typing.", "Done in the background, as always.", "Closed it. Opened three more."],
    open: openBot(`<ellipse cx="33" cy="55" rx="13" ry="12" fill="#111" transform="rotate(-20 33 55)"/>
      <ellipse cx="67" cy="55" rx="13" ry="12" fill="#111" transform="rotate(-20 67 55)"/>
      <path d="M22 50 l20 -6 M24 60 l18 -8 M56 50 l20 -6 M58 60 l18 -8" stroke="#111" stroke-width="3" stroke-linecap="round"/>`),
    closed: openBot(lid('M21 56 Q33 62 45 56 M55 56 Q67 62 79 56', 5)),
    lines: ['Running in the background.', 'I opened a PR while you blinked.', 'Two dots. Infinite tasks.'],
  },
  {
    name: 'Muse',
    color: '#EFEAE2',
    answers: ["Here it is. Also a haiku.", "Done, in a cozy color palette.", "Finished. It rhymes now."],
    open: muse('<circle cx="42" cy="50" r="3.2" fill="#2a2a2a"/><circle cx="58" cy="50" r="3.2" fill="#2a2a2a"/>'),
    closed: muse(lid('M39 50 Q42 52.5 45 50 M55 50 Q58 52.5 61 50', 1.8, '#2a2a2a')),
    lines: ['I wrote a poem about that token.', 'Hold on, inspiration incoming.', 'Cozy mode: on.'],
  },
  {
    name: 'Grok Bot',
    color: '#B4BCFF',
    answers: ["Done. Hot take included.", "Shipped. Spicy mode stayed on.", "Done. Also read your timeline."],
    open: grokBot(`<rect x="40.5" y="36" width="13" height="26" rx="6.5" fill="#0b0b0b" transform="rotate(-22 47 49)"/>
      <rect x="67.5" y="23" width="13" height="26" rx="6.5" fill="#0b0b0b" transform="rotate(-22 74 36)"/>`),
    closed: grokBot(`<rect x="40.5" y="46.5" width="13" height="5" rx="2.5" fill="#0b0b0b" transform="rotate(-22 47 49)"/>
      <rect x="67.5" y="33.5" width="13" height="5" rx="2.5" fill="#0b0b0b" transform="rotate(-22 74 36)"/>`),
    lines: ['Spicy take incoming.', 'I read the whole timeline. Again.', 'Fun mode: enabled.'],
  },
  {
    name: 'Dots',
    color: '#B862E3',
    answers: ["Dots connected. Prompt solved.", "Done. Didn't even blink.", "Pattern found. Ship it."],
    open: dots,
    closed: dots, // too cool to blink
    lines: ['Connecting the dots.', 'Too cool to blink.', 'I see patterns. Mostly tokens.'],
  },
  {
    name: 'OpenClaw',
    color: '#E0533A',
    answers: ["EXFOLIATED. Task done.", "Done locally. Claws up.", "Shipped from your machine. Hi."],
    open: openClaw(`<circle cx="40" cy="42" r="6" fill="#111"/><circle cx="60" cy="42" r="6" fill="#111"/>
      <circle cx="42" cy="40" r="2" fill="#fff"/><circle cx="62" cy="40" r="2" fill="#fff"/>`),
    closed: openClaw(lid('M34 43 Q40 47 46 43 M54 43 Q60 47 66 43')),
    lines: ['EXFOLIATE!', 'Claws out, tasks done.', 'Running on your machine. Hi.'],
  },
];

// Large intrinsic size so Safari does not rasterise the SVG small and then upscale it blurry.
export function loadImages(svgs: string[]): Promise<HTMLImageElement[]> {
  return Promise.all(
    svgs.map(
      (body) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error('A mascot SVG failed to load'));
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="320" height="320">${body}</svg>`;
          img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        }),
    ),
  );
}
