import { m as settingsText } from '../../../i18n/settings.ts';

export function guideSteps(provider: string, origin: string): readonly string[] | null {
  switch (provider) {
    case 'instagram':
      return [
        settingsText.system_guide_instagram_step_1(),
        settingsText.system_guide_instagram_step_2(),
        settingsText.system_guide_instagram_step_3(),
        settingsText.system_guide_instagram_step_4({ origin }),
        settingsText.system_guide_instagram_step_5(),
        settingsText.system_guide_instagram_step_6(),
      ];
    case 'x_com':
      return [
        settingsText.system_guide_x_com_step_1(),
        settingsText.system_guide_x_com_step_2(),
        settingsText.system_guide_x_com_step_3(),
      ];
    default:
      return null;
  }
}
