import fs from 'node:fs';
import path from 'node:path';
import { parseBackground, parseColor } from './color';

/** One image to create. */
export interface ImageSpec {
  /** Pixels: one number for a square, or [width, height]. */
  size: number | [number, number];
  /** How much of the image the logo fills, from 0.05 to 1. */
  scale?: number;
  /** "main" (the general one), a color, a gradient, or "transparent" (default). */
  background?: string;
  /** "original" (default), "gray", "none", or a color for a one-color silhouette. */
  logo?: string;
}

export interface Config {
  background: string;
  files: Record<string, ImageSpec>;
}

// En Android solo se ve el centro (72 de 108 dp) y lo seguro es un círculo del 61 %:
// un logo cuadrado al 43 % cabe completo en cualquier forma.
const ANDROID_SCALE = 0.43;

export const EXPO_CONFIG: Config = {
  background: '#ffffff',
  files: {
    'icon.png': { size: 1024, scale: 0.7, background: 'main' },
    'ios-dark.png': { size: 1024, scale: 0.7, background: 'transparent' },
    'ios-tinted.png': { size: 1024, scale: 0.7, background: '#000000', logo: 'gray' },
    'android-icon-foreground.png': { size: 1024, scale: ANDROID_SCALE, background: 'transparent' },
    'android-icon-background.png': { size: 1024, background: 'main', logo: 'none' },
    'android-icon-monochrome.png': { size: 1024, scale: ANDROID_SCALE, background: 'transparent', logo: '#ffffff' },
    'splash-icon.png': { size: 1024, scale: 0.6, background: 'transparent' },
    'favicon.png': { size: 64, scale: 1, background: 'transparent' },
    // El mismo margen que llevan los iconos del sistema; al 100 % se ve más grande que los demás.
    'notification-icon.png': { size: 96, scale: 0.85, background: 'transparent', logo: '#ffffff' },
  },
};

/** What Google Play asks for when you publish: the icon and the "feature graphic". */
export const GOOGLE_PLAY_CONFIG: Config = {
  background: '#ffffff',
  files: {
    'play-icon.png': { size: 512, scale: 0.7, background: 'main' },
    'feature-graphic.png': { size: [1024, 500], scale: 0.6, background: 'main' },
  },
};

const SPEC_KEYS = ['size', 'scale', 'background', 'logo'];
const MAX_SIZE = 8192;

export function dimensions(size: ImageSpec['size']): [number, number] {
  return typeof size === 'number' ? [size, size] : size;
}

export function isOutputImage(file: string): boolean {
  return /\.(png|jpe?g|webp)$/i.test(file);
}

export function checkSpec(spec: ImageSpec): void {
  if (!isObject(spec)) throw new Error('must be an object, such as { "size": 1024 }');
  const unknown = Object.keys(spec).find(key => !SPEC_KEYS.includes(key));
  if (unknown) throw new Error(`unknown option "${unknown}". Use ${SPEC_KEYS.join(', ')}`);

  const sides = Array.isArray(spec.size) ? spec.size : [spec.size, spec.size];
  if (sides.length !== 2 || !sides.every(side => Number.isInteger(side) && side >= 1 && side <= MAX_SIZE)) {
    throw new Error(`"size" must be a number of pixels up to ${MAX_SIZE}, such as 1024 or [800, 600]`);
  }
  const { scale, background, logo } = spec;
  if (scale !== undefined && !(typeof scale === 'number' && scale >= 0.05 && scale <= 1)) {
    throw new Error('"scale" must go from 0.05 to 1. For example, 0.7 is 70%');
  }
  if (background !== undefined && background !== 'main') parseBackground(background);
  if (logo !== undefined && !['original', 'gray', 'none'].includes(logo)) {
    try {
      parseColor(logo);
    } catch {
      throw new Error('"logo" must be "original", "gray", "none" or a color such as "#ffffff"');
    }
  }
}

/** The files of the JSON are exactly the ones that get created. */
export function readConfig(file: string): Config {
  let json: unknown;
  try {
    json = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new Error(`${file} does not exist. Create one with: npx @elberpg/ex-assets init`);
    throw new Error(`${file} is not valid JSON: ${(error as Error).message}`);
  }
  if (!isObject(json)) throw new Error(`${file} must be an object with "background" and "files"`);

  const unknown = Object.keys(json).find(key => !['background', 'files'].includes(key));
  if (unknown) throw new Error(`${file}: unknown option "${unknown}". Use background, files`);
  const { background = EXPO_CONFIG.background, files = EXPO_CONFIG.files } = json as Partial<Config>;
  try {
    parseBackground(background);
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`);
  }
  if (!isObject(files) || Object.keys(files).length === 0) throw new Error(`${file}: "files" must have at least one image`);

  for (const [name, spec] of Object.entries(files)) {
    if (path.basename(name) !== name || name.includes('\\') || !isOutputImage(name)) {
      throw new Error(`${file}: "${name}" must be a file name that ends in .png, .jpg or .webp`);
    }
    try {
      checkSpec(spec);
    } catch (error) {
      throw new Error(`${file}, ${name}: ${(error as Error).message}`);
    }
  }
  return { background, files };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
