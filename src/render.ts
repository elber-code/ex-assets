import fs from 'node:fs';
import path from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';
import { gradientSvg, parseBackground, parseColor, toRgb } from './color';
import { dimensions, type ImageSpec } from './config';

export interface Logo {
  /** The image as it is. */
  full: Buffer;
  /** Without its transparent margins, so "scale" measures the drawing and not the empty space. */
  trimmed: Buffer;
  width: number;
  height: number;
  /** A photo or a logo with a solid background: its silhouette is just a rectangle. */
  opaque: boolean;
  vector: boolean;
}

const SVG_SIDE = 2048;
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

export async function loadLogo(file: string): Promise<Logo> {
  if (!fs.existsSync(file)) throw new Error(`${file} does not exist`);
  let full: Buffer;
  let vector: boolean;
  try {
    const { width = 0, height = 0, format, density = 72 } = await sharp(file).metadata();
    vector = format === 'svg';
    // Un SVG se dibuja grande desde el principio; si no, saldría borroso al ampliarlo.
    const options = vector ? { density: Math.min(100000, Math.max(1, (density * SVG_SIDE) / Math.max(width, height, 1))) } : {};
    full = await sharp(file, options).rotate().ensureAlpha().png().toBuffer();
  } catch (error) {
    throw new Error(`${file} could not be read as an image: ${(error as Error).message}`);
  }

  const { data, info } = await sharp(full).raw().toBuffer({ resolveWithObject: true });
  let [left, top, right, bottom] = [info.width, info.height, -1, -1];
  let opaque = true;
  for (let index = 3, pixel = 0; index < data.length; index += 4, pixel++) {
    const alpha = data[index]!;
    if (alpha < 250) opaque = false;
    if (alpha <= 8) continue;
    const x = pixel % info.width;
    const y = (pixel - x) / info.width;
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  }
  if (right < 0) throw new Error(`${file} is completely transparent`);
  const trimmed = await sharp(full).extract({ left, top, width: right - left + 1, height: bottom - top + 1 }).png().toBuffer();
  return { full, trimmed, width: info.width, height: info.height, opaque, vector };
}

/** Creates one image. `main` is the general background. */
export async function render(logo: Logo, spec: ImageSpec, main: string, output: string): Promise<void> {
  const [width, height] = dimensions(spec.size);
  const background = parseBackground((spec.background === 'main' ? main : spec.background) ?? 'transparent');
  const canvas =
    background && background.colors.length > 1
      ? sharp(gradientSvg(background, width, height))
      : sharp({ create: { width, height, channels: 4, background: background ? { ...toRgb(background.colors[0]!), alpha: 1 } : CLEAR } });

  const layers: OverlayOptions[] = [];
  if (spec.logo !== 'none') layers.push({ input: await drawLogo(logo, spec, width, height), gravity: 'centre' });
  // Primero se une todo: sharp aplica lo demás antes de la capa aunque se escriba después.
  let image = sharp(await canvas.composite(layers).png().toBuffer());

  // Apple no acepta un icono con canal de transparencia, aunque no se use. Google Play sí lo pide en el suyo.
  if (background && path.basename(output) !== 'play-icon.png') image = image.removeAlpha();
  if (/\.jpe?g$/i.test(output)) image = image.flatten({ background: '#ffffff' }).jpeg({ quality: 92 });
  else if (/\.webp$/i.test(output)) image = image.webp({ quality: 92 });
  else image = image.png({ compressionLevel: 9 });
  await image.toFile(output);
}

async function drawLogo(logo: Logo, spec: ImageSpec, width: number, height: number): Promise<Buffer> {
  const scale = spec.scale ?? 1;
  const box = { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
  const resized = sharp(spec.scale === undefined ? logo.full : logo.trimmed).resize({ ...box, fit: 'inside' });
  if (spec.logo === undefined || spec.logo === 'original') return resized.png().toBuffer();

  const { data, info } = await resized.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (spec.logo === 'gray') toGray(data);
  else {
    const { r, g, b } = toRgb(parseColor(spec.logo));
    for (let index = 0; index < data.length; index += 4) data.set([r, g, b], index);
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

/** iPhone tints the light parts, so the lightest one becomes white. If not, a dark logo would disappear. */
function toGray(data: Buffer): void {
  const light = (index: number) => 0.2126 * data[index]! + 0.7152 * data[index + 1]! + 0.0722 * data[index + 2]!;
  let max = 0;
  for (let index = 0; index < data.length; index += 4) if (data[index + 3]! > 128) max = Math.max(max, light(index));
  for (let index = 0; index < data.length; index += 4) {
    const gray = max < 1 ? 255 : Math.min(255, Math.round((light(index) / max) * 255));
    data.set([gray, gray, gray], index);
  }
}
