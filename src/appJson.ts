import { parseBackground } from './color';
import type { Config } from './config';

/** Where Expo projects keep these images. */
const FOLDER = './assets/images';

/** What goes in app.json for the images that were created, or `null` if there are none. */
export function appJson({ background, files }: Config): object | null {
  const image = (name: string) => (name in files ? `${FOLDER}/${name}` : undefined);
  const color = parseBackground(background)?.colors[0];
  const icon = image('icon.png');
  const [dark, tinted] = [image('ios-dark.png'), image('ios-tinted.png')];
  const foregroundImage = image('android-icon-foreground.png');
  const splash = image('splash-icon.png');
  const favicon = image('favicon.png');

  const expo = {
    icon,
    ios: icon && (dark || tinted) ? { icon: { light: icon, dark, tinted } } : undefined,
    android: foregroundImage && {
      adaptiveIcon: {
        foregroundImage,
        backgroundImage: image('android-icon-background.png'),
        monochromeImage: image('android-icon-monochrome.png'),
        backgroundColor: color,
      },
    },
    web: favicon && { favicon },
    plugins: splash && [['expo-splash-screen', { image: splash, imageWidth: 200, backgroundColor: color }]],
  };
  return Object.values(expo).some(Boolean) ? { expo } : null;
}
