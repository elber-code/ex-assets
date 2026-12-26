import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import sharp from 'sharp';
import { project, read } from './helpers.mjs';

test('image cambia tamaño, margen, fondo y formato', async t => {
  const { at, run } = await project(t);
  assert.equal(run('image', 'logo.png', 'small.png', '--size', '400', '--scale', '0.5', '--bg', '#fff').status, 0);
  const small = await read(at('small.png'));
  assert.deepEqual([small.width, small.height, small.at(0, 0)], [400, 400, [255, 255, 255, 255]]);
  assert.ok(Math.abs(small.drawn([255, 255, 255, 255]) - 0.5) < 0.01);

  assert.equal(run('image', 'logo.png', 'out/same.webp').status, 0);
  const same = await read(at('out/same.webp'));
  assert.deepEqual([same.width, same.format, same.at(0, 0)[3]], [200, 'webp', 0], 'sin opciones solo cambia el formato');
  assert.deepEqual([same.at(0.2, 0.5)[3], same.at(0.3, 0.5)[3]], [0, 255], 'y conserva su margen');

  assert.equal(run('image', 'logo.png', 'wide.jpg', '--size', '800x600').status, 0);
  const wide = await read(at('wide.jpg'));
  assert.deepEqual([wide.width, wide.height, wide.at(0, 0)], [800, 600, [255, 255, 255, 255]]);
  assert.equal(run('image', 'logo.png', 'gray.png', '--logo', 'gray').status, 0);
  assert.deepEqual((await read(at('gray.png'))).at(0.5, 0.5), [255, 255, 255, 255]);
});

test('un SVG pequeño sale nítido', async t => {
  const { at, run } = await project(t);
  fs.writeFileSync(at('logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="8" height="16" fill="#f00"/><rect x="8" width="8" height="16" fill="#00f"/></svg>');
  assert.match(run('image', 'logo.svg', 'logo.webp').stderr, /has no fixed size/);
  assert.equal(run('image', 'logo.svg', 'big.png', '--size', '1024').status, 0);
  const { data, info } = await sharp(at('big.png')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let blurry = 0;
  for (let x = 0; x < info.width; x++) {
    const [r, , b] = data.subarray((512 * info.width + x) * 3);
    if (r > 10 && b > 10) blurry++;
  }
  assert.ok(blurry <= 4, `${blurry} puntos borrosos`);
});

test('una foto girada en la cámara sale derecha', async t => {
  const { at, run } = await project(t);
  await sharp({ create: { width: 300, height: 200, channels: 3, background: '#208AEF' } }).withMetadata({ orientation: 6 }).jpeg().toFile(at('photo.jpg'));
  assert.equal(run('image', 'photo.jpg', 'photo.png').status, 0);
  const { width, height } = await read(at('photo.png'));
  assert.deepEqual([width, height], [200, 300]);
});

test('cada error dice qué pasó y no crea nada', async t => {
  const { root, at, run } = await project(t);
  const bad = (name, json) => fs.writeFileSync(at(name), typeof json === 'string' ? json : JSON.stringify(json));
  bad('broken.json', '{');
  bad('key.json', { files: { 'a.png': { size: 10, scal: 1 } } });
  bad('size.json', { files: { 'a.png': { size: '10' } } });
  bad('path.json', { files: { '../a.png': { size: 10 } } });
  bad('color.json', { background: 'blue' });
  bad('empty.json', { files: {} });
  bad('text.png', 'no es una imagen');
  const before = fs.readdirSync(root).sort();
  const cases = [
    [['nothing.png'], /nothing\.png does not exist/],
    [['text.png'], /could not be read as an image/],
    [['logo.png', '--bg', 'blue'], /"blue" is not a color/],
    [['logo.png', '--bg', '90deg, #fff'], /two colors or more/],
    [['logo.png', '--color', '#fff'], /Unknown option '--color'/],
    [['logo.png', '--scale', '0.5'], /only for "image"/],
    [['logo.png', 'a', 'b'], /"b" is one argument too many/],
    [['key.json'], /the logo goes first/],
    [['logo.png', 'none.json'], /none\.json does not exist/],
    [['logo.png', 'broken.json'], /broken\.json is not valid JSON/],
    [['logo.png', 'key.json'], /key\.json, a\.png: unknown option "scal"/],
    [['logo.png', 'size.json'], /size\.json, a\.png: "size" must be/],
    [['logo.png', 'path.json'], /must be a file name/],
    [['logo.png', 'color.json'], /color\.json: "blue" is not a color/],
    [['logo.png', 'empty.json'], /at least one image/],
    [['google-play'], /which logo/],
    [['init', 'config.txt'], /must end in \.json/],
    [['image', 'logo.png'], /write the image and the new one/],
    [['image', 'logo.png', 'a.gif'], /must end in \.png/],
    [['image', 'logo.png', 'logo.png'], /already exists/],
    [['image', 'logo.png', 'a.png', '--size', 'big'], /must be such as 512/],
    [['image', 'logo.png', 'a.png', '--scale', '2'], /"scale" must go from/],
    [['image', 'logo.png', 'a.png', '--logo', 'red'], /"logo" must be/],
  ];
  for (const [args, message] of cases) {
    const { status, stderr } = run(...args);
    assert.equal(status, 1, args.join(' '));
    assert.match(stderr, message);
    assert.equal(stderr.trim().split('\n').length, 1, stderr);
  }
  assert.deepEqual(fs.readdirSync(root).sort(), before);
  assert.match(run('--help').stdout, /google-play/);
  assert.equal(run().status, 0);
});
