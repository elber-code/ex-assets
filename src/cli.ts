#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { parseBackground } from './color';
import { checkSpec, dimensions, EXPO_CONFIG, GOOGLE_PLAY_CONFIG, isOutputImage, readConfig, type Config, type ImageSpec } from './config';
import { PREVIEW_MARK, previewHtml } from './preview';
import { loadLogo, render, type Logo } from './render';

const HELP = `
  npx @elberpg/ex-assets <logo> [config.json] [folder]

    Creates a folder with every image that Expo uses, and a preview to check them.
    Your project does not change: you move the images when they look right.
    The best logo is square, with no background, and an SVG or a PNG of 1024 x 1024.

    ex-assets logo.png                      creates logo-assets/
    ex-assets logo.png --bg "#208AEF"       with your color
    ex-assets logo.png my-icons             creates my-icons/
    ex-assets logo.png ex-assets.json       with your own sizes and colors

  npx @elberpg/ex-assets google-play <logo> [config.json] [folder]

    The icon (512 x 512) and the feature graphic (1024 x 500) for the store.

  npx @elberpg/ex-assets init [google-play] [config.json]

    Creates the JSON with every size, scale and color, so you can change them.

  npx @elberpg/ex-assets image <image> <new image>

    Creates one image from another: size, format (.png, .jpg, .webp), margin and color.

    ex-assets image logo.svg logo.png --size 512
    ex-assets image logo.png small.png --size 1024 --scale 0.5 --bg "#ffffff"

  Options
    --bg <color>      "#208AEF", a gradient "#208AEF, #0B1B33" or "135deg, #208AEF, #0B1B33"
    --size <pixels>   512 or 800x600 (only for image)
    --scale <number>  how much of the image the logo fills: 0.5 is half (only for image)
    --logo <color>    paints the logo in one color, or "gray" (only for image)
    --force           replaces files that already exist
    --help
`;

const NAME = 'npx @elberpg/ex-assets';

interface Options {
  bg?: string;
  size?: string;
  scale?: string;
  logo?: string;
  force?: boolean;
}

async function main(argv: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      bg: { type: 'string' },
      size: { type: 'string' },
      scale: { type: 'string' },
      logo: { type: 'string' },
      force: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help || positionals.length === 0) {
    console.log(HELP);
    return;
  }
  const [command, ...rest] = positionals;
  if (command === 'image') return createImage(rest, values);

  const only = (['size', 'scale', 'logo'] as const).find(name => values[name] !== undefined);
  if (only) throw new Error(`--${only} is only for "image". For the whole folder, create a JSON with: ${NAME} init`);
  if (command === 'init') return createConfig(rest, values);
  if (command === 'google-play') return createFolder(rest, values, GOOGLE_PLAY_CONFIG, 'google-play');
  return createFolder(positionals, values, EXPO_CONFIG, 'assets');
}

/** The logo goes first; the JSON and the folder, in any order. */
async function createFolder(args: string[], options: Options, base: Config, suffix: string): Promise<void> {
  const [source, ...rest] = args;
  if (!source) throw new Error(`which logo? For example: ${NAME} google-play logo.png`);
  if (source.endsWith('.json')) throw new Error(`the logo goes first. For example: ${NAME} logo.png ${source}`);
  const configs = rest.filter(arg => arg.endsWith('.json'));
  const folders = rest.filter(arg => !arg.endsWith('.json'));
  if (configs.length > 1 || folders.length > 1) throw new Error(`"${(configs.length > 1 ? configs : folders)[1]}" is one argument too many. If a name has spaces, put it in quotes`);

  const config = configs[0] ? readConfig(configs[0]) : base;
  const main = options.bg ?? config.background;
  parseBackground(main);
  const used = { ...config, background: main };
  const logo = await loadLogo(source);

  const folder = folders[0] ?? `${path.parse(source).name}-${suffix}`;
  const names = Object.keys(used.files);
  if (!options.force) checkFolder(folder, [...names, 'preview.html']);
  fs.mkdirSync(folder, { recursive: true });
  await Promise.all(names.map(name => render(logo, used.files[name]!, main, path.join(folder, name))));
  fs.writeFileSync(path.join(folder, 'preview.html'), previewHtml(used, path.basename(source), String(Date.now())));

  console.log(`\n  Created ${names.length} ${names.length === 1 ? 'image' : 'images'} in ${path.join(folder, path.sep)}\n`);
  const width = Math.max(...names.map(name => name.length));
  for (const name of names) console.log(`    ${name.padEnd(width)}  ${describe(used.files[name]!, main)}`);
  warn(logo, used);
  console.log(`\n  Check them before you use them: ${path.join(folder, 'preview.html')}`);
  if (!configs[0]) console.log(`  To change sizes and colors: ${NAME} init${suffix === 'assets' ? '' : ` ${suffix}`}`);
  console.log('');
}

/** A folder made by this command is replaced. In any other one, your files are not. */
function checkFolder(folder: string, names: string[]): void {
  if (!fs.existsSync(folder)) return;
  if (!fs.statSync(folder).isDirectory()) throw new Error(`${folder} is a file, not a folder`);
  const preview = path.join(folder, 'preview.html');
  if (fs.existsSync(preview) && fs.readFileSync(preview, 'utf8').includes(PREVIEW_MARK)) return;
  const found = names.filter(name => fs.existsSync(path.join(folder, name)));
  if (found.length) throw new Error(`${folder} already has ${found.join(', ')}, so nothing was changed. Use another folder, or --force to replace them`);
}

function createConfig(args: string[], options: Options): void {
  const play = args[0] === 'google-play';
  const [file = play ? 'google-play.json' : 'ex-assets.json', extra] = play ? args.slice(1) : args;
  if (extra) throw new Error(`"${extra}" is one argument too many`);
  if (!file.endsWith('.json')) throw new Error(`"${file}" must end in .json`);
  const base = play ? GOOGLE_PLAY_CONFIG : EXPO_CONFIG;
  const background = options.bg ?? base.background;
  parseBackground(background);
  checkFile(file, options);

  // Un renglón por imagen, para compararlas y cambiarlas de un vistazo.
  const lines = Object.entries(base.files).map(([name, spec]) => {
    const fields = Object.entries(spec).map(([key, value]) => `${JSON.stringify(key)}: ${JSON.stringify(value).replace(',', ', ')}`);
    return `    ${JSON.stringify(name)}: { ${fields.join(', ')} }`;
  });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `{\n  "background": ${JSON.stringify(background)},\n  "files": {\n${lines.join(',\n')}\n  }\n}\n`);
  console.log(`\n  Created ${file}\n\n  Change it and use it with your logo:\n\n    ${NAME} logo.png ${file}\n`);
}

async function createImage(args: string[], options: Options): Promise<void> {
  const [source, output, extra] = args;
  if (!source || !output) throw new Error(`write the image and the new one. For example: ${NAME} image logo.svg logo.png --size 512`);
  if (extra) throw new Error(`"${extra}" is one argument too many. If a name has spaces, put it in quotes`);
  if (!isOutputImage(output)) throw new Error(`"${output}" must end in .png, .jpg or .webp`);
  const logo = await loadLogo(source);

  const spec: ImageSpec = { size: options.size === undefined ? sourceSize(logo) : readSize(options.size), background: options.bg, logo: options.logo };
  if (options.scale !== undefined) spec.scale = Number(options.scale);
  checkSpec(spec);
  checkFile(output, options);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  await render(logo, spec, 'transparent', output);
  console.log(`\n  Created ${output}  ${describe(spec, 'transparent')}\n`);
}

function sourceSize({ width, height, vector }: Logo): [number, number] {
  if (vector) throw new Error('an SVG has no fixed size. Add one, such as --size 512');
  return [width, height];
}

function readSize(text: string): ImageSpec['size'] {
  const match = /^(\d+)(?:x(\d+))?$/i.exec(text);
  if (!match) throw new Error(`--size "${text}" must be such as 512 or 800x600`);
  return match[2] ? [Number(match[1]), Number(match[2])] : Number(match[1]);
}

function checkFile(file: string, options: Options): void {
  if (!options.force && fs.existsSync(file)) throw new Error(`${file} already exists, so it was not changed. Use another name, or --force to replace it`);
}

function describe(spec: ImageSpec, main: string): string {
  const background = (spec.background === 'main' ? main : spec.background) ?? 'transparent';
  const logo = spec.logo === 'none' ? 'no logo' : `logo at ${Math.round((spec.scale ?? 1) * 100)}%${spec.logo && spec.logo !== 'original' ? ` in ${spec.logo}` : ''}`;
  return `${dimensions(spec.size).join(' x ').padEnd(11)}  ${logo}, background ${background}`;
}

function warn(logo: Logo, { files }: Config): void {
  const warnings: string[] = [];
  const silhouettes = Object.keys(files).filter(name => ![undefined, 'original', 'none', 'gray'].includes(files[name]!.logo));
  if (logo.opaque && silhouettes.length) {
    warnings.push(`Your logo has no transparent background, so it is a solid square in ${silhouettes.join(' and ')}. Use a PNG or SVG with transparency.`);
  }
  const largest = Math.max(...Object.values(files).map(spec => (spec.logo === 'none' ? 0 : Math.max(...dimensions(spec.size)) * (spec.scale ?? 1))));
  if (!logo.vector && Math.max(logo.width, logo.height) < largest) {
    warnings.push(`Your logo is ${logo.width} x ${logo.height}, so it can look blurry. Use one of 1024 x 1024 or more, or an SVG.`);
  }
  for (const text of warnings) console.log(`\n  ! ${text}`);
}

main(process.argv.slice(2)).catch((error: NodeJS.ErrnoException) => {
  // parseArgs explica de más; con el primer renglón basta.
  const message = error.code?.startsWith('ERR_PARSE_ARGS') ? `${error.message.split('. ')[0]}. See ${NAME} --help` : error.message;
  console.error(`ex-assets: ${message}`);
  process.exitCode = 1;
});
