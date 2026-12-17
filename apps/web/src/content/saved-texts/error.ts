import type { Says } from '../../base/api/write-failure.ts';
import { m as settingsText } from '../../i18n/settings.ts';

export const SAVED_TEXT_SAYS: Says = {
  codes: {
    saved_text_exists: () => settingsText.settings_saved_text_exists(),
    saved_text_limit: () => settingsText.settings_saved_text_limit(),
  },
  details: {
    saved_text_name_invalid: () => settingsText.settings_saved_text_name_invalid(),
    saved_text_invalid: () => settingsText.settings_saved_text_invalid(),
  },
};
