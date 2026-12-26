export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** Colors in order, and the angle of the gradient as in CSS (180 goes from top to bottom). */
export interface Background {
  colors: string[];
  angle: number;
}

/** "#fff" or "#ffffff" → "#ffffff". */
export function parseColor(text: string): string {
  const color = typeof text === 'string' ? text.trim().toLowerCase() : '';
  if (/^#[0-9a-f]{6}$/.test(color)) return color;
  if (/^#[0-9a-f]{3}$/.test(color)) return `#${[...color.slice(1)].map(digit => digit + digit).join('')}`;
  throw new Error(`"${text}" is not a color. Use one such as "#208AEF"`);
}

export function toRgb(color: string): Rgb {
  const value = Number.parseInt(color.slice(1), 16);
  return { r: value >> 16, g: (value >> 8) & 255, b: value & 255 };
}

/** "#208AEF", "#208AEF, #0B1B33" or "135deg, #208AEF, #0B1B33". `null` when it is transparent. */
export function parseBackground(text: string): Background | null {
  if (typeof text !== 'string') throw new Error('"background" must be text, such as "#208AEF" or "#208AEF, #0B1B33"');
  if (text.trim().toLowerCase() === 'transparent') return null;
  const parts = text.split(',').map(part => part.trim());
  const angle = /^(-?\d+(?:\.\d+)?)deg$/.exec(parts[0] ?? '');
  const colors = (angle ? parts.slice(1) : parts).map(parseColor);
  if (angle && colors.length < 2) throw new Error(`"${text}" needs two colors or more to be a gradient`);
  return { colors, angle: angle ? Number(angle[1]) : 180 };
}

/** The gradient as an SVG that fills the image, with the same angles as CSS. */
export function gradientSvg({ colors, angle }: Background, width: number, height: number): Buffer {
  const radians = (angle * Math.PI) / 180;
  const [x, y] = [Math.sin(radians), -Math.cos(radians)];
  const half = (Math.abs(width * x) + Math.abs(height * y)) / 2;
  const point = (side: number) => [width / 2 + side * half * x, height / 2 + side * half * y].map(value => value.toFixed(2));
  const [x1, y1] = point(-1);
  const [x2, y2] = point(1);
  const stops = colors.map((color, index) => `<stop offset="${index / (colors.length - 1)}" stop-color="${color}"/>`).join('');
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  );
}
