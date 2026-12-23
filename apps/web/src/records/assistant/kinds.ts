import { m as settingsText } from '../../i18n/settings.ts';
import type { AssistantStatus } from './queries.ts';
import { SHOWN_LIST } from './shown-list.ts';

type Kind = AssistantStatus['kinds'][number];

interface KindLabel {
  readonly name: () => string;
  readonly what: () => string;
}

export const COMPANY_NAME = 'Anthropic';
export const COMPANY_RETENTION =
  'https://platform.claude.com/docs/en/manage-claude/api-and-data-retention';

export const KIND_LABELS: Readonly<Record<Kind, KindLabel>> = {
  brief: {
    name: () => settingsText.settings_assistant_kind_brief(),
    what: () => settingsText.settings_assistant_kind_brief_what(),
  },
  rewrite_text: {
    name: () => settingsText.settings_assistant_kind_rewrite(),
    what: () => settingsText.settings_assistant_kind_rewrite_what(),
  },
  brand: {
    name: () => settingsText.settings_assistant_kind_brand(),
    what: () => settingsText.settings_assistant_kind_brand_what(),
  },
  channels: {
    name: () => settingsText.settings_assistant_kind_channels(),
    what: () => settingsText.settings_assistant_kind_channels_what(),
  },
  free_times: {
    name: () => settingsText.settings_assistant_kind_times(),
    what: () => settingsText.settings_assistant_kind_times_what(),
  },
  recent_posts: {
    name: () => settingsText.settings_assistant_kind_posts(),
    what: () => settingsText.settings_assistant_kind_posts_what(),
  },
  images: {
    name: () => settingsText.settings_assistant_kind_images(),
    what: () => settingsText.settings_assistant_kind_images_what(),
  },
};

// A page left open during an upgrade may get a company, a version or a kind that its labels don't describe.
export function describesList({ company, dataVersion, kinds }: AssistantStatus): boolean {
  return (
    company === SHOWN_LIST.company &&
    dataVersion === SHOWN_LIST.dataVersion &&
    kinds.every((kind) => Object.hasOwn(KIND_LABELS, kind))
  );
}
