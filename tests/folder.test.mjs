import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import sharp from 'sharp';
import { project, read } from './helpers.mjs';

const RED = [204, 0, 0, 255];
const CLEAR = [0, 0, 0, 0];
const near = (actual, expected, margin = 3) => assert.ok(actual.every((value, index) => Math.abs(value - expected[index]) <= margin), `${actual} no es ${expected}`);

test('crea todas las imágenes de Expo con su tamaño, escala y fondo', async t => {
  const { root, at, run } = await project(t);
  const { status, stdout, stderr } = run('logo.png', '--bg', '#208AEF');
  assert.equal(status, 0, stderr);
  assert.match(stdout, /Created 9 images in logo-assets/);
  assert.deepEqual(fs.readdirSync(root).sort(), ['logo-assets', 'logo.png']);
  assert.equal(fs.readdirSync(at('logo-assets')).length, 10);

  const blue = [32, 138, 239, 255];
  const icon = await read(at('logo-assets/icon.png'));
  assert.deepEqual([icon.width, icon.height, icon.channels], [1024, 1024, 3], 'sin transparencia, como pide Apple');
  assert.deepEqual([icon.at(0, 0), icon.at(0.5, 0.5)], [blue, RED]);
  // La escala mide el dibujo, no el margen transparente del logo.
  assert.ok(Math.abs(icon.drawn(blue) - 0.7) < 0.01);

  const foreground = await read(at('logo-assets/android-icon-foreground.png'));
  assert.deepEqual([foreground.channels, foreground.at(0, 0), foreground.at(0.5, 0.5)], [4, CLEAR, RED]);
  assert.ok(Math.abs(foreground.drawn(CLEAR) - 0.43) < 0.01);

  const background = await read(at('logo-assets/android-icon-background.png'));
  assert.deepEqual([background.at(0, 0), background.at(0.5, 0.5)], [blue, blue], 'el fondo no lleva logo');

  const monochrome = await read(at('logo-assets/android-icon-monochrome.png'));
  assert.deepEqual([monochrome.at(0, 0), monochrome.at(0.5, 0.5)], [CLEAR, [255, 255, 255, 255]]);

  const tinted = await read(at('logo-assets/ios-tinted.png'));
  assert.deepEqual([tinted.channels, tinted.at(0, 0), tinted.at(0.5, 0.5)], [3, [0, 0, 0, 255], [255, 255, 255, 255]], 'un logo oscuro también se ve');
  assert.deepEqual((await read(at('logo-assets/ios-dark.png'))).at(0, 0), CLEAR);
  assert.equal((await read(at('logo-assets/favicon.png'))).width, 64);
  assert.equal((await read(at('logo-assets/notification-icon.png'))).width, 96);
});

test('google-play crea el icono de 512 y el gráfico de 1024 x 500', async t => {
  const { at, run } = await project(t);
  assert.equal(run('google-play', 'logo.png', '--bg', '#ffffff').status, 0);
  const icon = await read(at('logo-google-play/play-icon.png'));
  assert.deepEqual([icon.width, icon.height, icon.channels], [512, 512, 4], 'PNG de 32 bits');
  const graphic = await read(at('logo-google-play/feature-graphic.png'));
  assert.deepEqual([graphic.width, graphic.height, graphic.channels], [1024, 500, 3], 'sin transparencia');
  assert.deepEqual(graphic.at(0.5, 0.5), RED);
  assert.doesNotMatch(fs.readFileSync(at('logo-google-play/preview.html'), 'utf8'), /app\.json/);
});

test('degradados con ángulo, como en CSS', async t => {
  const { at, run } = await project(t);
  run('logo.png', 'down', '--bg', '#ff0000, #0000ff');
  const down = await read(at('down/icon.png'));
  near(down.at(0.5, 0), [255, 0, 0, 255]);
  near(down.at(0.5, 1), [0, 0, 255, 255]);
  run('logo.png', 'right', '--bg', '90deg, #ff0000, #0000ff');
  const right = await read(at('right/icon.png'));
  near(right.at(0, 0.5), [255, 0, 0, 255]);
  near(right.at(1, 0.5), [0, 0, 255, 255]);
});

test('init exporta un JSON que da lo mismo, y se puede cambiar', async t => {
  const { at, run } = await project(t);
  assert.equal(run('init', '--bg', '#208AEF').status, 0);
  assert.equal(run('init').status, 1, 'no reemplaza el JSON');
  const config = JSON.parse(fs.readFileSync(at('ex-assets.json'), 'utf8'));
  assert.equal(config.background, '#208AEF');

  run('logo.png', 'a', '--bg', '#208AEF');
  assert.equal(run('logo.png', 'ex-assets.json', 'b').status, 0);
  for (const name of Object.keys(config.files)) assert.ok(fs.readFileSync(at('a', name)).equals(fs.readFileSync(at('b', name))), name);

  config.files = { 'banner.jpg': { size: [800, 200], scale: 0.5, background: 'main', logo: '#00ff00' } };
  fs.writeFileSync(at('mine.json'), JSON.stringify(config));
  assert.equal(run('logo.png', 'mine.json', 'c', '--bg', '#000').status, 0);
  assert.deepEqual(fs.readdirSync(at('c')).sort(), ['banner.jpg', 'preview.html'], 'solo lo que dice el JSON');
  const banner = await read(at('c/banner.jpg'));
  assert.deepEqual([banner.width, banner.height, banner.format], [800, 200, 'jpeg']);
  near(banner.at(0, 0), [0, 0, 0, 255]);
  near(banner.at(0.5, 0.5), [0, 255, 0, 255], 6);

  assert.equal(run('init', 'google-play').status, 0);
  assert.equal(run('logo.png', 'google-play.json', 'd').status, 0);
  assert.equal((await read(at('d/feature-graphic.png'))).width, 1024);
});

test('reemplaza su propia carpeta, pero no tus archivos', async t => {
  const { at, run } = await project(t);
  assert.equal(run('logo.png').status, 0);
  assert.equal(run('logo.png', '--bg', '#000000').status, 0);
  assert.deepEqual((await read(at('logo-assets/icon.png'))).at(0, 0), [0, 0, 0, 255]);

  fs.mkdirSync(at('images'));
  fs.writeFileSync(at('images/icon.png'), 'mío');
  const { status, stderr } = run('logo.png', 'images');
  assert.equal(status, 1);
  assert.match(stderr, /images already has icon\.png, so nothing was changed/);
  assert.deepEqual(fs.readdirSync(at('images')), ['icon.png']);
  assert.equal(fs.readFileSync(at('images/icon.png'), 'utf8'), 'mío');
  assert.equal(run('logo.png', 'images', '--force').status, 0);
  assert.equal((await read(at('images/icon.png'))).width, 1024);
});

test('la vista previa trae lo que va en app.json', async t => {
  const { at, run } = await project(t);
  run('logo.png', '--bg', '#208AEF, #0B1B33');
  const html = fs.readFileSync(at('logo-assets/preview.html'), 'utf8');
  const { expo } = JSON.parse(/<pre>(.*)<\/pre>/s.exec(html)[1].replaceAll('&quot;', '"'));
  assert.deepEqual(expo.ios.icon, { light: './assets/images/icon.png', dark: './assets/images/ios-dark.png', tinted: './assets/images/ios-tinted.png' });
  assert.equal(expo.android.adaptiveIcon.backgroundColor, '#208aef');
  assert.equal(expo.plugins[0][0], 'expo-splash-screen');
});

test('avisa cuando el logo no sirve bien', async t => {
  const { at, run } = await project(t);
  await sharp({ create: { width: 300, height: 300, channels: 3, background: '#208AEF' } }).jpeg().toFile(at('photo.jpg'));
  const { stdout } = run('photo.jpg');
  assert.match(stdout, /no transparent background/);
  assert.match(stdout, /300 x 300, so it can look blurry/);
  await sharp({ create: { width: 10, height: 10, channels: 4, background: '#00000000' } }).png().toFile(at('empty.png'));
  assert.match(run('empty.png').stderr, /completely transparent/);
});
