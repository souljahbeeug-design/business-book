/**
 * App-wide font: Inter, bundled with the app (assets/fonts).
 *
 * Why: on some Android phones (e.g. Tecno, Infinix, Oppo) the maker's own
 * system font makes bold text measure too narrow, so the last letter is cut
 * off ("Commen", "+ Ad", "Shar"). Using our own font gives the same, correct
 * result on every phone.
 *
 * How: every style made with StyleSheet.create that sets text properties gets
 * the matching Inter file as fontFamily, and its fontWeight is removed (the
 * weight is already in the font file; keeping it would make Android fake-bold
 * it a second time). Styles that already name a fontFamily (icons) are left alone.
 *
 * Must be imported before any screen (see index.ts).
 */
import { StyleSheet } from 'react-native';

export const fontFiles = {
  'Inter-Regular': require('../../assets/fonts/Inter-Regular.otf'),
  'Inter-Medium': require('../../assets/fonts/Inter-Medium.otf'),
  'Inter-SemiBold': require('../../assets/fonts/Inter-SemiBold.otf'),
  'Inter-Bold': require('../../assets/fonts/Inter-Bold.otf'),
  'Inter-ExtraBold': require('../../assets/fonts/Inter-ExtraBold.otf'),
};

export function interFor(weight: unknown): string {
  switch (String(weight ?? '400')) {
    case '100':
    case '200':
    case '300':
    case '400':
    case 'normal':
      return 'Inter-Regular';
    case '500':
      return 'Inter-Medium';
    case '600':
      return 'Inter-SemiBold';
    case '700':
    case 'bold':
      return 'Inter-Bold';
    default:
      return 'Inter-ExtraBold'; // 800, 900
  }
}

const TEXT_KEYS = ['fontSize', 'fontWeight', 'lineHeight', 'letterSpacing'];

/** Returns a copy of one style with Inter applied, or the style unchanged. */
export function withInter<T extends Record<string, any>>(style: T): T {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return style;
  if (style.fontFamily) return style;
  if (!TEXT_KEYS.some((k) => k in style)) return style;
  const { fontWeight, ...rest } = style;
  return { ...rest, fontFamily: interFor(fontWeight) } as unknown as T;
}

let patched = false;

export function patchStyleSheet() {
  if (patched) return;
  patched = true;
  const original = StyleSheet.create;
  try {
    (StyleSheet as any).create = (styles: Record<string, any>) => {
      const out: Record<string, any> = {};
      for (const key of Object.keys(styles)) out[key] = withInter(styles[key]);
      return original(out as any);
    };
  } catch {
    // If React Native ever stops allowing this, the app keeps the phone's own font.
  }
}

patchStyleSheet();
