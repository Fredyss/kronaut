import { m as systemText } from '../../../i18n/system.ts';

type StepsFor = (origin: string) => readonly string[];

const instagram: StepsFor = (origin) => [
  systemText.system_guide_instagram_step_1(),
  systemText.system_guide_instagram_step_2(),
  systemText.system_guide_instagram_step_3(),
  systemText.system_guide_instagram_step_4({ origin }),
  systemText.system_guide_instagram_step_5(),
  systemText.system_guide_instagram_step_6(),
];

const xCom: StepsFor = () => [
  systemText.system_guide_x_com_step_1(),
  systemText.system_guide_x_com_step_2(),
  systemText.system_guide_x_com_step_3(),
];

const facebook: StepsFor = (origin) => [
  systemText.system_guide_facebook_step_1(),
  systemText.system_guide_facebook_step_2(),
  systemText.system_guide_facebook_step_3(),
  systemText.system_guide_facebook_step_4({ origin }),
  systemText.system_guide_facebook_step_5({ origin }),
  systemText.system_guide_facebook_step_6(),
];

const threads: StepsFor = (origin) => [
  systemText.system_guide_threads_step_1(),
  systemText.system_guide_threads_step_2(),
  systemText.system_guide_threads_step_3(),
  systemText.system_guide_threads_step_4({ origin }),
  systemText.system_guide_threads_step_5(),
  systemText.system_guide_threads_step_6(),
];

const STEPS: ReadonlyMap<string, StepsFor> = new Map([
  ['instagram', instagram],
  ['x_com', xCom],
  ['facebook', facebook],
  ['threads', threads],
]);

export function guideSteps(provider: string, origin: string): readonly string[] | null {
  return STEPS.get(provider)?.(origin) ?? null;
}
