// The water: Matrix rain on its own layer. Each new glyph is drawn bright and the layer fades a little every
// frame, which leaves the green trails. Glyphs near a light (a bot or a token) are lit near-white.

export interface Light {
  x: number;
  y: number;
  r: number;
}

interface Column {
  row: number;
  acc: number;
  speed: number; // rows per second
  queue: string; // glyphs still to fall in this column
  prev: string;
}

const KATA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン';
const pick = (s: string): string => s[Math.floor(Math.random() * s.length)] ?? '0';

// Half the chunks are vector components ("0.42", "-1.37") falling top to bottom: the vector matrix.
function chunk(): string {
  if (Math.random() < 0.5) return (Math.random() * 4 - 2).toFixed(2) + ' ';
  let s = '';
  for (let n = 4 + Math.random() * 8; n > 0; n--) s += Math.random() < 0.2 ? pick('0123456789') : pick(KATA);
  return s;
}

export function createRain() {
  const layer = document.createElement('canvas');
  const lctx = layer.getContext('2d');
  if (lctx === null) throw new Error('Canvas 2D is not available');
  let cols: Column[] = [];
  let rows = 0;
  let fs = 16;
  let dpr = 1;

  const newColumn = (): Column => ({ row: -Math.floor(Math.random() * rows), acc: 0, speed: 8 + Math.random() * 14, queue: '', prev: '' });

  return {
    resize(w: number, h: number, ratio: number): void {
      dpr = ratio;
      fs = w < 600 ? 14 : 16;
      layer.width = Math.round(w * dpr);
      layer.height = Math.round(h * dpr);
      rows = Math.ceil(h / fs);
      cols = Array.from({ length: Math.ceil(w / fs) }, newColumn);
      // Opaque from the start, so drawing the layer fully replaces the previous frame.
      lctx.fillStyle = '#000';
      lctx.fillRect(0, 0, layer.width, layer.height);
    },

    draw(ctx: CanvasRenderingContext2D, dt: number, lights: Light[]): void {
      // A page that starts 0 px tall (an iframe, some in-app browsers) has a 0-sized layer, and drawing it throws.
      if (layer.width === 0 || layer.height === 0) return;
      lctx.fillStyle = `rgba(0, 0, 0, ${1 - Math.pow(0.95, dt * 60)})`;
      lctx.fillRect(0, 0, layer.width, layer.height);
      // A 5% fade rounds to no change below 10/255, which leaves grey ghosts of every glyph. Subtracting 1 per
      // frame takes them the rest of the way to black (black pixels only flicker between 0 and 1).
      lctx.globalCompositeOperation = 'difference';
      lctx.fillStyle = '#010101';
      lctx.fillRect(0, 0, layer.width, layer.height);
      lctx.globalCompositeOperation = 'source-over';
      lctx.font = `${fs * dpr}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      lctx.textBaseline = 'top';
      lctx.textAlign = 'center';

      cols.forEach((col, i) => {
        col.acc += dt * col.speed;
        while (col.acc >= 1) {
          col.acc -= 1;
          col.row++;
          if (col.row > rows + 4) Object.assign(col, newColumn(), { row: -Math.floor(Math.random() * 12) });
          if (col.row < 0) continue;
          if (!col.queue) col.queue = chunk();
          const ch = col.queue[0] ?? ' ';
          col.queue = col.queue.slice(1);
          const x = i * fs + fs / 2;
          const y = col.row * fs;
          const lit = lights.some((l) => Math.hypot(x - l.x, y + fs / 2 - l.y) < l.r);
          // Repaint the previous head green, then the new head bright.
          lctx.fillStyle = '#000';
          lctx.fillRect((x - fs / 2) * dpr, (y - fs) * dpr, fs * dpr, fs * dpr);
          lctx.fillStyle = lit ? '#9dffbf' : '#1fcf63';
          lctx.fillText(col.prev, x * dpr, (y - fs) * dpr);
          lctx.fillStyle = lit ? '#ffffff' : '#c9ffd9';
          lctx.fillText(ch, x * dpr, y * dpr);
          col.prev = ch;
        }
      });
      ctx.drawImage(layer, 0, 0);
    },
  };
}
