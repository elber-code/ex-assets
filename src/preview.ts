import { appJson } from './appJson';
import { parseBackground, toRgb } from './color';
import { dimensions, type Config } from './config';

/** Marks the folders made by this command, the only ones it replaces without asking. */
export const PREVIEW_MARK = '<meta name="generator" content="@elberpg/ex-assets">';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const STYLE = `
:root{color-scheme:light dark;--page:#f4f5f7;--card:#fff;--text:#16181d;--soft:#5f6673;--line:#e1e4ea}
@media(prefers-color-scheme:dark){:root{--page:#111317;--card:#1b1e24;--text:#eceef2;--soft:#9aa2b1;--line:#2b3039}}
*{box-sizing:border-box}
body{margin:0 auto;max-width:1080px;padding:40px 24px 64px;background:var(--page);color:var(--text);font:15px/1.5 system-ui,sans-serif}
h1{font-size:26px;margin:0}h2{font-size:17px;margin:36px 0 12px}p{margin:4px 0 0;color:var(--soft)}
.row{display:flex;flex-wrap:wrap;align-items:flex-start;gap:28px}
figure{margin:0;text-align:center}
figcaption{margin-top:12px;font-size:13px;color:var(--soft)}
.icon{position:relative;width:120px;height:120px;margin:0 auto;overflow:hidden}
/* Una línea fina, para que un icono blanco o negro no se pierda en la página. */
.icon::before{content:"";position:absolute;inset:0;z-index:1;border-radius:inherit;box-shadow:inset 0 0 0 1px #8884}
.icon img{position:absolute;inset:0;width:100%;height:100%}
.ios{border-radius:27px}.circle{border-radius:50%}.squircle{border-radius:36px}.play{border-radius:24px}
/* Android solo muestra 72 de los 108 dp de cada capa. */
.icon .layer{inset:-25%;width:150%;height:150%;max-width:none}
.themed{background:#d6e3ff}.themed img{filter:url(#themed)}
.dark{background:linear-gradient(#313131,#141414)}
.tinted::after{content:"";position:absolute;inset:0;background:#7fc4ff;mix-blend-mode:multiply}
.phone{width:150px;height:300px;border-radius:24px;border:1px solid var(--line);display:grid;place-items:center;margin:0 auto}
.phone img{width:77px}
.tab{display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:10px;border:1px solid var(--line);font-size:13px}.tab img{width:16px;height:16px}
.bar{display:flex;align-items:center;gap:12px;width:220px;padding:14px;border-radius:16px;background:#e7e5ee;color:#1b1b1f;font-size:13px}.badge{display:grid;place-items:center;width:30px;height:30px;border-radius:50%}.badge img{width:20px;height:20px}
.wide{width:512px;max-width:100%;display:block}
.files{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px}
.files b{display:block;color:var(--text);font-weight:600;overflow-wrap:anywhere}
.checks{width:fit-content;margin:0 auto;border-radius:8px;overflow:hidden;background:repeating-conic-gradient(#c3c7cf 0 25%,#dfe2e7 0 50%) 0/16px 16px}
.checks img{display:block;max-width:100%;max-height:120px}
pre{margin:0;padding:18px;overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:14px;font-size:13px}
button{margin:14px 0 10px;padding:7px 14px;border:1px solid var(--line);border-radius:9px;background:var(--card);color:inherit;font:inherit;cursor:pointer}
`;

export function previewHtml(config: Config, source: string, version: string): string {
  const { files } = config;
  const has = (name: string) => name in files;
  // El número evita que el navegador muestre la imagen de la vez anterior.
  const url = (name: string) => `${encodeURIComponent(name)}?${version}`;
  const img = (name: string, css = '') => `<img src="${url(name)}" alt=""${css && ` class="${css}"`}>`;
  const figure = (content: string, caption: string) => `<figure>${content}<figcaption>${caption}</figcaption></figure>`;
  const section = (title: string, figures: string[]) => (figures.length ? `<h2>${title}</h2><div class="row">${figures.join('')}</div>` : '');
  const color = parseBackground(config.background)?.colors[0] ?? '#ffffff';

  // Android pone el icono blanco en un círculo de color, y lo oscurece si es muy claro.
  const { r, g, b } = toRgb(color);
  const badge = 0.2126 * r + 0.7152 * g + 0.0722 * b > 180 ? '#5f6368' : color;

  const iphone: string[] = [];
  if (has('icon.png')) iphone.push(figure(`<div class="icon ios">${img('icon.png')}</div>`, 'Light'));
  if (has('ios-dark.png')) iphone.push(figure(`<div class="icon ios dark">${img('ios-dark.png')}</div>`, 'Dark'));
  if (has('ios-tinted.png')) iphone.push(figure(`<div class="icon ios tinted">${img('ios-tinted.png')}</div>`, 'Tinted'));

  const android: string[] = [];
  if (has('android-icon-foreground.png')) {
    const layers = `${has('android-icon-background.png') ? img('android-icon-background.png', 'layer') : ''}${img('android-icon-foreground.png', 'layer')}`;
    for (const [shape, label] of [['circle', 'Circle'], ['squircle', 'Rounded']]) {
      android.push(figure(`<div class="icon ${shape}" style="background:${color}">${layers}</div>`, label!));
    }
  }
  if (has('android-icon-monochrome.png')) {
    android.push(figure(`<div class="icon circle themed">${img('android-icon-monochrome.png', 'layer')}</div>`, 'Themed (Android 13+)'));
  }

  const others: string[] = [];
  if (has('splash-icon.png')) others.push(figure(`<div class="phone" style="background:${color}">${img('splash-icon.png')}</div>`, 'Splash screen'));
  if (has('notification-icon.png')) others.push(figure(`<div class="bar"><span class="badge" style="background:${badge}">${img('notification-icon.png')}</span><span>New message</span></div>`, 'Android notification'));
  if (has('favicon.png')) others.push(figure(`<div class="tab">${img('favicon.png')}<span>My app</span></div>`, 'Browser tab'));

  const play: string[] = [];
  if (has('play-icon.png')) play.push(figure(`<div class="icon play">${img('play-icon.png')}</div>`, 'Store icon'));
  if (has('feature-graphic.png')) play.push(figure(img('feature-graphic.png', 'wide'), 'Feature graphic'));

  const all = Object.entries(files).map(([name, spec]) => figure(`<div class="checks">${img(name)}</div>`, `<b>${escape(name)}</b>${dimensions(spec.size).join(' × ')}`));
  const snippet = appJson(config);
  const json = snippet
    ? `<h2>For your app.json</h2><p>Move the images to assets/images and add this. If you already have plugins, keep them and add this one.</p>
<button onclick="navigator.clipboard.writeText(document.querySelector('pre').textContent).then(()=>{this.textContent='Copied'})">Copy</button>
<pre>${escape(JSON.stringify(snippet, null, 2))}</pre>`
    : '';

  // Android usa la silueta y le pone su color: eso hace el filtro. Con `mask` no se vería al abrir el archivo sin servidor.
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">${PREVIEW_MARK}
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Preview of ${escape(source)}</title><style>${STYLE}</style></head>
<body><h1>Check your images</h1><p>Made from ${escape(source)}. ${snippet ? 'They are not in your app until you move them.' : 'Upload them when they look right.'}</p>
<svg width="0" height="0" style="position:absolute"><filter id="themed" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 .157 0 0 0 0 .278 0 0 0 0 .467 0 0 0 1 0"/></filter></svg>
${section('iPhone', iphone)}${section('Android', android)}${section('Splash and more', others)}${section('Google Play', play)}
<h2>All the files</h2><div class="files">${all.join('')}</div>
${json}
</body></html>
`;
}
