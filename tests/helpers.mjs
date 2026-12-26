import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const cli = path.resolve(import.meta.dirname, '../lib/cli.js');

/** Carpeta temporal con un logo de 100 x 100 rojo y con margen transparente de 50 por lado. */
export async function project(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ex-assets-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const at = (...names) => path.join(root, ...names);
  await sharp({ create: { width: 200, height: 200, channels: 4, background: '#00000000' } })
    .composite([{ input: { create: { width: 100, height: 100, channels: 4, background: '#cc0000' } }, left: 50, top: 50 }])
    .png()
    .toFile(at('logo.png'));
  const run = (...args) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8' });
    return { status, stdout, stderr };
  };
  return { root, at, run };
}

/** Medidas, canales y el color [r, g, b, a] de un punto, de 0 a 1. */
export async function read(file) {
  const { channels, width, height, format } = await sharp(file).metadata();
  const data = await sharp(file).ensureAlpha().raw().toBuffer();
  const at = (x, y) => {
    const index = (Math.min(height - 1, Math.floor(y * height)) * width + Math.min(width - 1, Math.floor(x * width))) * 4;
    return [...data.subarray(index, index + 4)];
  };
  // Cuánto ocupa el dibujo a lo ancho, en la mitad de la imagen.
  const drawn = corner => {
    let count = 0;
    for (let x = 0; x < width; x++) if (at((x + 0.5) / width, 0.5).join() !== corner.join()) count++;
    return count / width;
  };
  return { channels, width, height, format, at, drawn };
}
