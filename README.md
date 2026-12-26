# @elberpg/ex-assets

Every Expo icon and the splash screen **from one logo**, with one command.  
It creates a separate folder with a preview, so you can check how they look before you use them. Your project is not touched.

[![npm version](https://img.shields.io/npm/v/@elberpg/ex-assets.svg)](https://www.npmjs.com/package/@elberpg/ex-assets)
[![license](https://img.shields.io/npm/l/@elberpg/ex-assets.svg)](./LICENSE)
[![platform](https://img.shields.io/badge/platform-Expo-blue.svg)](https://expo.dev)

> **Documentación en español:** [README_ES.md](./README_ES.md)

## Contents

- [Preview](#preview)
- [Create the images](#create-the-images)
- [Use them in your app](#use-them-in-your-app)
- [Google Play](#google-play)
- [Change sizes and colors](#change-sizes-and-colors)
- [A single image](#a-single-image)
- [Options](#options)
- [Good to know](#good-to-know)

---

## Preview

The page that comes with your images:

![The preview with the iPhone and Android icons](./screenshots/preview.png)

The same files in a real app:

![The icons on iPhone and Android](./screenshots/devices.png)

---

## Create the images

There is nothing to install. You need Node 20.9 or newer.

```bash
npx @elberpg/ex-assets logo.png --bg "#208AEF"
```

It creates `logo-assets/`:

| File | What it is for |
|---|---|
| `icon.png` | The main icon, and the one for iPhone |
| `ios-dark.png` · `ios-tinted.png` | The iPhone icon in dark and tinted mode |
| `android-icon-foreground.png` · `android-icon-background.png` | The two layers of the Android icon |
| `android-icon-monochrome.png` | The silhouette that Android 13 paints with the colors of the phone |
| `splash-icon.png` | The splash screen |
| `favicon.png` | The browser tab |
| `notification-icon.png` | Android notifications |
| `preview.html` | Open it to see how they look |

### Tips for your logo

- **No background.** With a transparent one it looks right everywhere. With a solid one, the Android silhouette and the notifications come out as a square.
- **Square**, or close to it. A very wide or very tall one also works, but it looks small, because all of it has to fit.
- **Large.** An SVG, or a 1024 × 1024 PNG. JPG and WebP also work.

To give the folder another name, write it at the end:

```bash
npx @elberpg/ex-assets logo.png my-icons
```

## Use them in your app

1. Open `preview.html` and check that they look right.
2. Move the images to `assets/images/`.
3. Copy to your `app.json` what is at the end of the preview:

```json
{
  "expo": {
    "icon": "./assets/images/icon.png",
    "ios": {
      "icon": {
        "light": "./assets/images/icon.png",
        "dark": "./assets/images/ios-dark.png",
        "tinted": "./assets/images/ios-tinted.png"
      }
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/images/android-icon-foreground.png",
        "backgroundImage": "./assets/images/android-icon-background.png",
        "monochromeImage": "./assets/images/android-icon-monochrome.png",
        "backgroundColor": "#208aef"
      }
    },
    "web": { "favicon": "./assets/images/favicon.png" },
    "plugins": [
      ["expo-splash-screen", { "image": "./assets/images/splash-icon.png", "imageWidth": 200, "backgroundColor": "#208aef" }]
    ]
  }
}
```

The icon and the splash screen show up when you build the app again, not in Expo Go.

If you use `expo-notifications`, add its icon too: `["expo-notifications", { "icon": "./assets/images/notification-icon.png", "color": "#208aef" }]`. Android shows it in white inside a circle of that color.

## Google Play

What the store asks for when you publish: the 512 × 512 icon and the 1024 × 500 feature graphic, with your logo in the center.

```bash
npx @elberpg/ex-assets google-play logo.png --bg "#208AEF, #0B1B33"
```

![The Google Play icon and feature graphic](./screenshots/google-play.png)

## Change sizes and colors

`init` creates a JSON with everything that is used, so you can change it:

```bash
npx @elberpg/ex-assets init --bg "#208AEF"
```

```json
{
  "background": "#208AEF",
  "files": {
    "icon.png": { "size": 1024, "scale": 0.7, "background": "main" },
    "ios-dark.png": { "size": 1024, "scale": 0.7, "background": "transparent" },
    "ios-tinted.png": { "size": 1024, "scale": 0.7, "background": "#000000", "logo": "gray" },
    "android-icon-foreground.png": { "size": 1024, "scale": 0.43, "background": "transparent" },
    "android-icon-background.png": { "size": 1024, "background": "main", "logo": "none" },
    "android-icon-monochrome.png": { "size": 1024, "scale": 0.43, "background": "transparent", "logo": "#ffffff" },
    "splash-icon.png": { "size": 1024, "scale": 0.6, "background": "transparent" },
    "favicon.png": { "size": 64, "scale": 1, "background": "transparent" },
    "notification-icon.png": { "size": 96, "scale": 0.85, "background": "transparent", "logo": "#ffffff" }
  }
}
```

Then use it with your logo:

```bash
npx @elberpg/ex-assets logo.png ex-assets.json
```

| Key | What it is |
|---|---|
| `size` | The pixels: `1024`, or `[1024, 500]` if it is not a square |
| `scale` | How much the logo fills: `0.7` is 70%. Smaller means more margin |
| `background` | `"main"` uses the general background above. Also a color, a gradient or `"transparent"` |
| `logo` | `"original"`, `"gray"`, `"none"` (only the background) or a color to make it a silhouette |

A gradient is two colors or more. It goes from top to bottom, or at the angle you give it, as in CSS:

```json
"background": "135deg, #208AEF, #0B1B33"
```

Only the files in the JSON are created. Remove the ones you do not use and add your own:

```json
"banner.jpg": { "size": [1200, 630], "scale": 0.5, "background": "main" }
```

For the Google Play ones, `npx @elberpg/ex-assets init google-play` creates `google-play.json`.

## A single image

`image` creates one image from another. Use it to change the size or the format, or to give the logo some margin:

```bash
npx @elberpg/ex-assets image logo.svg logo.png --size 512
npx @elberpg/ex-assets image photo.png photo.webp --size 800x600
npx @elberpg/ex-assets image logo.png with-margin.png --size 1024 --scale 0.5 --bg "#ffffff"
```

The format comes from the name: `.png`, `.jpg` or `.webp`.

## Options

| Option | |
|---|---|
| `--bg` | A color or a gradient. Without it, white (in `image`, transparent) |
| `--force` | Replaces files that already exist |
| `--size` | Only in `image`: `512` or `800x600` |
| `--scale` | Only in `image`: `0.5` leaves the logo at half |
| `--logo` | Only in `image`: a color, or `gray` |

## Good to know

- **It does not delete your files.** If you run the command again, it replaces the folder it made. If the folder is yours and already has an `icon.png`, it stops and tells you.
- **The logo needs a transparent background** for the Android silhouette and the notifications. With a solid one they come out as a square, and the command tells you.
- **`scale` measures the drawing**, not the transparent margin of your file.
- **The silhouette has a single color**, so the details inside are not visible. If your logo needs them, use a simpler one there.
- **A dark logo is hard to see in `ios-dark.png`.** Give it `"logo": "#ffffff"` in the JSON.
- **The splash screen does not accept gradients** in Expo. The first color is used.

## License

MIT
