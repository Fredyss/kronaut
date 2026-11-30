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

const bluesky: StepsFor = () => [systemText.system_guide_bluesky_step_1()];

const discord: StepsFor = () => [
  systemText.system_guide_discord_step_1(),
  systemText.system_guide_discord_step_2(),
  systemText.system_guide_discord_step_3(),
];

const discordBot: StepsFor = () => [
  systemText.system_guide_discord_bot_step_1(),
  systemText.system_guide_discord_bot_step_2(),
  systemText.system_guide_discord_bot_step_3(),
  systemText.system_guide_discord_bot_step_4(),
];

const STEPS: ReadonlyMap<string, StepsFor> = new Map([
  ['instagram', instagram],
  ['x_com', xCom],
  ['facebook', facebook],
  ['threads', threads],
  ['bluesky', bluesky],
  ['discord', discord],
  ['discord_bot', discordBot],
]);

const WITHOUT_CALLBACK: ReadonlySet<string> = new Set(['bluesky']);

export function guideSteps(provider: string, origin: string): readonly string[] | null {
  return STEPS.get(provider)?.(origin) ?? null;
}

export function guideShowsCallback(provider: string): boolean {
  return !WITHOUT_CALLBACK.has(provider);
}
