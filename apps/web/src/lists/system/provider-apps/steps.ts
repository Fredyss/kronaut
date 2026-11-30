import { m as systemText } from '../../../i18n/system.ts';

export function guideSteps(provider: string, origin: string): readonly string[] | null {
  switch (provider) {
    case 'instagram':
      return [
        systemText.system_guide_instagram_step_1(),
        systemText.system_guide_instagram_step_2(),
        systemText.system_guide_instagram_step_3(),
        systemText.system_guide_instagram_step_4({ origin }),
        systemText.system_guide_instagram_step_5(),
        systemText.system_guide_instagram_step_6(),
      ];
    case 'x_com':
      return [
        systemText.system_guide_x_com_step_1(),
        systemText.system_guide_x_com_step_2(),
        systemText.system_guide_x_com_step_3(),
      ];
    default:
      return null;
  }
}
