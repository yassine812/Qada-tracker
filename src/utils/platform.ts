import { Capacitor } from '@capacitor/core';

export const publicSiteOrigin = 'https://qada-tracker-five.vercel.app';

/** Native installs load the packaged app, independently of browser PWA support. */
export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}
