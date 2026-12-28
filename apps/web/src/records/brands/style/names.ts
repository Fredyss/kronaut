import { m as settingsText } from '../../../i18n/settings.ts';
import type { Background } from './styles.ts';

const COLOURS: Readonly<Record<Background, () => string>> = {
  main: () => settingsText.settings_style_color_main(),
  accent: () => settingsText.settings_style_color_accent(),
  light: () => settingsText.settings_style_color_light(),
  dark: () => settingsText.settings_style_color_dark(),
};

const LAYOUTS: Readonly<Record<string, () => string>> = {
  headline: () => settingsText.settings_style_layout_headline(),
  photo: () => settingsText.settings_style_layout_photo(),
  quote: () => settingsText.settings_style_layout_quote(),
  event: () => settingsText.settings_style_layout_event(),
  number: () => settingsText.settings_style_layout_number(),
  list: () => settingsText.settings_style_layout_list(),
  product: () => settingsText.settings_style_layout_product(),
};

export function colourName(colour: Background): string {
  return COLOURS[colour]();
}

export function layoutName(id: string): string {
  return LAYOUTS[id]?.() ?? id;
}
