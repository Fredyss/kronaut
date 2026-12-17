import { m as systemText } from '../../../i18n/system.ts';
import type { ProviderAppState } from './queries.ts';

type SetupUrls = Pick<ProviderAppState, 'deauthorizeUrl' | 'deletionUrl'>;
type StepsFor = (urls: SetupUrls) => readonly string[];

interface MetaUrls {
  readonly deauthorizeUrl: string;
  readonly deletionUrl: string;
}

function metaSteps(urls: SetupUrls, steps: (meta: MetaUrls) => readonly string[]) {
  const { deauthorizeUrl, deletionUrl } = urls;
  return deauthorizeUrl === null || deletionUrl === null
    ? []
    : steps({ deauthorizeUrl, deletionUrl });
}

const instagram: StepsFor = (urls) => [
  systemText.system_guide_instagram_step_1(),
  systemText.system_guide_instagram_step_2(),
  systemText.system_guide_instagram_step_3(),
  ...metaSteps(urls, (meta) => [systemText.system_guide_instagram_step_4(meta)]),
  systemText.system_guide_instagram_step_5(),
  systemText.system_guide_instagram_step_6(),
];

const xCom: StepsFor = () => [
  systemText.system_guide_x_com_step_1(),
  systemText.system_guide_x_com_step_2(),
  systemText.system_guide_x_com_step_3(),
];

const facebook: StepsFor = (urls) => [
  systemText.system_guide_facebook_step_1(),
  systemText.system_guide_facebook_step_2(),
  systemText.system_guide_facebook_step_3(),
  ...metaSteps(urls, ({ deauthorizeUrl, deletionUrl }) => [
    systemText.system_guide_facebook_step_4({ deletionUrl }),
    systemText.system_guide_facebook_step_5({ deauthorizeUrl }),
  ]),
  systemText.system_guide_facebook_step_6(),
];

const threads: StepsFor = (urls) => [
  systemText.system_guide_threads_step_1(),
  systemText.system_guide_threads_step_2(),
  systemText.system_guide_threads_step_3(),
  ...metaSteps(urls, (meta) => [systemText.system_guide_threads_step_4(meta)]),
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

const linkedin: StepsFor = () => [
  systemText.system_guide_linkedin_step_1(),
  systemText.system_guide_linkedin_step_2(),
  systemText.system_guide_linkedin_step_3(),
  systemText.system_guide_linkedin_step_4(),
  systemText.system_guide_linkedin_step_5(),
];

const pinterest: StepsFor = () => [
  systemText.system_guide_pinterest_step_1(),
  systemText.system_guide_pinterest_step_2(),
  systemText.system_guide_pinterest_step_3(),
  systemText.system_guide_pinterest_step_4(),
  systemText.system_guide_pinterest_step_5(),
];

const youtube: StepsFor = () => [
  systemText.system_guide_youtube_step_1(),
  systemText.system_guide_youtube_step_2(),
  systemText.system_guide_youtube_step_3(),
  systemText.system_guide_youtube_step_4(),
  systemText.system_guide_youtube_step_5(),
  systemText.system_guide_youtube_step_6(),
];

const tiktok: StepsFor = () => [
  systemText.system_guide_tiktok_step_1(),
  systemText.system_guide_tiktok_step_2(),
  systemText.system_guide_tiktok_step_3(),
  systemText.system_guide_tiktok_step_4(),
  systemText.system_guide_tiktok_step_5(),
  systemText.system_guide_tiktok_step_6(),
  systemText.system_guide_tiktok_step_7(),
  systemText.system_guide_tiktok_step_8(),
];

const STEPS: ReadonlyMap<string, StepsFor> = new Map([
  ['instagram', instagram],
  ['x_com', xCom],
  ['facebook', facebook],
  ['threads', threads],
  ['bluesky', bluesky],
  ['discord', discord],
  ['discord_bot', discordBot],
  ['linkedin', linkedin],
  ['pinterest', pinterest],
  ['youtube', youtube],
  ['tiktok', tiktok],
]);

export function guideSteps(app: Pick<ProviderAppState, 'provider'> & SetupUrls) {
  return STEPS.get(app.provider)?.(app) ?? null;
}
