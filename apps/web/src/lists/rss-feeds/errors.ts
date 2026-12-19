import { errorCode } from '../../base/api/errors.ts';
import { type Place, type Placed, placeDetails } from '../../base/api/field-errors.ts';
import { m as settingsText } from '../../i18n/settings.ts';

type Field = 'url' | 'name' | 'template';

export interface FeedErrors {
  readonly url?: string;
  readonly name?: string;
  readonly template?: string;
  readonly channels: readonly string[];
  readonly form?: string;
}

type ChannelName = (index: number) => string;

const URL_ERRORS: Readonly<Record<string, () => string>> = {
  url_invalid: () => settingsText.settings_feed_url_invalid(),
  feed_unreachable: () => settingsText.settings_feed_unreachable(),
  feed_invalid: () => settingsText.settings_feed_invalid(),
};

const CHANNEL_INDEX = /^body\.channelIds\.(\d+)$/;

function channelError(code: string, channel: string): string | null {
  if (code === 'not_found') return settingsText.settings_feed_channel_gone();
  if (code === 'channel_unsupported') {
    return settingsText.settings_feed_channel_unsupported({ channel });
  }
  if (code === 'queue_empty') return settingsText.settings_feed_channel_queue({ channel });
  if (code === 'channel_manual_only') {
    return settingsText.settings_feed_channel_manual_only({ channel });
  }
  return null;
}

function fieldError(path: string, code: string): Placed<Field> | null {
  const url = Object.hasOwn(URL_ERRORS, code) ? URL_ERRORS[code] : undefined;
  if (path === 'body.url' && url !== undefined) return ['url', url()];
  if (path === 'body.name' && code === 'name_invalid') {
    return ['name', settingsText.settings_feed_name_invalid()];
  }
  if (path === 'body.template' && code === 'template_invalid') {
    return ['template', settingsText.settings_feed_template_invalid()];
  }
  return null;
}

function place(channelName: ChannelName): Place<Field | 'channel'> {
  return ({ path, code }) => {
    const index = CHANNEL_INDEX.exec(path)?.[1];
    if (index === undefined) return fieldError(path, code);
    const message = channelError(code, channelName(Number(index)));
    return message === null ? null : ['channel', message];
  };
}

export function feedErrors(error: unknown, channelName: ChannelName): FeedErrors {
  if (errorCode(error) === 'rss_feed_limit') {
    return { channels: [], form: settingsText.settings_feed_limit() };
  }
  const { placed, form } = placeDetails(error, place(channelName));
  const fields: Partial<Record<Field, string>> = Object.fromEntries(
    placed.filter(([slot]) => slot !== 'channel'),
  );
  const channels = placed.filter(([slot]) => slot === 'channel').map(([, text]) => text);
  return { ...fields, channels, ...(form === undefined ? {} : { form }) };
}
