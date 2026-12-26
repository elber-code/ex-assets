# @elberpg/ex-assets

Todos los iconos y el splash de Expo **a partir de un logo**, con un comando.  
Crea una carpeta aparte con una vista previa, para que revises cómo quedan antes de usarlos. No toca tu proyecto.

[![npm version](https://img.shields.io/npm/v/@elberpg/ex-assets.svg)](https://www.npmjs.com/package/@elberpg/ex-assets)
[![license](https://img.shields.io/npm/l/@elberpg/ex-assets.svg)](./LICENSE)
[![platform](https://img.shields.io/badge/platform-Expo-blue.svg)](https://expo.dev)

> **English docs:** [README.md](./README.md)

## Índice

- [Vista previa](#vista-previa)
- [Crear las imágenes](#crear-las-imágenes)
- [Usarlas en tu app](#usarlas-en-tu-app)
- [Google Play](#google-play)
- [Cambiar tamaños y colores](#cambiar-tamaños-y-colores)
- [Una sola imagen](#una-sola-imagen)
- [Opciones](#opciones)
- [Conviene saber](#conviene-saber)

---

## Vista previa

La página que se crea junto con tus imágenes:

![La vista previa con los iconos de iPhone y Android](./screenshots/preview.png)

Los mismos archivos en una app real:

![Los iconos en iPhone y Android](./screenshots/devices.png)

---

## Crear las imágenes

No hay que instalar nada. Necesitas Node 20.9 o más nuevo.

```bash
npx @elberpg/ex-assets logo.png --bg "#208AEF"
```

Crea `logo-assets/`:

| Archivo | Para qué es |
|---|---|
| `icon.png` | El icono principal y el de iPhone |
| `ios-dark.png` · `ios-tinted.png` | El icono de iPhone en modo oscuro y teñido |
| `android-icon-foreground.png` · `android-icon-background.png` | Las dos capas del icono de Android |
| `android-icon-monochrome.png` | La silueta que Android 13 pinta con los colores del teléfono |
| `splash-icon.png` | La pantalla de inicio |
| `favicon.png` | La pestaña del navegador |
| `notification-icon.png` | Las notificaciones de Android |
| `preview.html` | Ábrelo para ver cómo quedan |

### Recomendaciones para tu logo

- **Sin fondo.** Con fondo transparente se ve bien en todos. Si trae un fondo sólido, la silueta de Android y las notificaciones salen como un cuadrado.
- **Cuadrado**, o casi. Uno muy ancho o muy alto también funciona, pero queda pequeño, porque tiene que caber completo.
- **Grande.** Un SVG, o un PNG de 1024 × 1024. También acepta JPG y WebP.

Para darle otro nombre a la carpeta, escríbelo al final:

```bash
npx @elberpg/ex-assets logo.png mis-iconos
```

## Usarlas en tu app

1. Abre `preview.html` y revisa que se vean bien.
2. Mueve las imágenes a `assets/images/`.
3. Copia a tu `app.json` lo que aparece al final de la vista previa:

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

El icono y el splash se ven al volver a compilar la app, no en Expo Go.

Si usas `expo-notifications`, agrega también su icono: `["expo-notifications", { "icon": "./assets/images/notification-icon.png", "color": "#208aef" }]`. Android lo muestra en blanco, dentro de un círculo de ese color.

## Google Play

Lo que te pide la tienda al publicar: el icono de 512 × 512 y el gráfico de funciones de 1024 × 500, con tu logo al centro.

```bash
npx @elberpg/ex-assets google-play logo.png --bg "#208AEF, #0B1B33"
```

![El icono y el gráfico de Google Play](./screenshots/google-play.png)

## Cambiar tamaños y colores

`init` crea un JSON con todo lo que se usa, para que lo cambies:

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

Después úsalo con tu logo:

```bash
npx @elberpg/ex-assets logo.png ex-assets.json
```

| Clave | Qué es |
|---|---|
| `size` | Los pixeles: `1024`, o `[1024, 500]` si no es cuadrada |
| `scale` | Cuánto ocupa el logo: `0.7` es el 70 %. Más chico, más margen |
| `background` | `"main"` usa el fondo general de arriba. También un color, un degradado o `"transparent"` |
| `logo` | `"original"`, `"gray"`, `"none"` (solo el fondo) o un color para dejarlo como silueta |

Un degradado son dos colores o más. Va de arriba hacia abajo, o con el ángulo que le pongas, como en CSS:

```json
"background": "135deg, #208AEF, #0B1B33"
```

Se crean solo los archivos que están en el JSON. Quita los que no uses y agrega los tuyos:

```json
"banner.jpg": { "size": [1200, 630], "scale": 0.5, "background": "main" }
```

Para las de Google Play, `npx @elberpg/ex-assets init google-play` crea `google-play.json`.

## Una sola imagen

`image` crea una imagen a partir de otra. Sirve para cambiar el tamaño o el formato, o para darle margen al logo:

```bash
npx @elberpg/ex-assets image logo.svg logo.png --size 512
npx @elberpg/ex-assets image foto.png foto.webp --size 800x600
npx @elberpg/ex-assets image logo.png con-margen.png --size 1024 --scale 0.5 --bg "#ffffff"
```

El formato sale del nombre: `.png`, `.jpg` o `.webp`.

## Opciones

| Opción | |
|---|---|
| `--bg` | Un color o un degradado. Si no lo pones, es blanco (en `image`, transparente) |
| `--force` | Reemplaza archivos que ya existen |
| `--size` | Solo en `image`: `512` o `800x600` |
| `--scale` | Solo en `image`: `0.5` deja el logo a la mitad |
| `--logo` | Solo en `image`: un color, o `gray` |

## Conviene saber

- **No borra tus archivos.** Si vuelves a correr el comando, reemplaza la carpeta que él creó. Si la carpeta es tuya y ya tiene un `icon.png`, se detiene y te avisa.
- **El logo necesita fondo transparente** para la silueta de Android y las notificaciones. Con un fondo sólido salen como un cuadrado, y el comando te avisa.
- **`scale` mide el dibujo**, no el margen transparente que traiga tu archivo.
- **La silueta es de un solo color**, así que los detalles de adentro no se ven. Si tu logo los necesita, usa ahí uno más simple.
- **Un logo oscuro casi no se ve en `ios-dark.png`.** Ponle `"logo": "#ffffff"` en el JSON.
- **El splash no acepta degradados** en Expo. Se usa el primer color.

## Licencia

MIT
