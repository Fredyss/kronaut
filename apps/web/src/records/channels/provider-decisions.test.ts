import { describe, expect, it } from 'vitest';
import { m } from '../../base/locale/i18n.ts';
import { knownProviders, providerUi } from '../../base/providers/ui.ts';

interface Decisions {
  readonly chat: boolean;
  readonly insights: boolean;
  readonly consent: boolean;
  readonly followers: boolean;
  readonly disconnectNote: string | null;
}

const NONE: Decisions = {
  chat: false,
  insights: false,
  consent: false,
  followers: false,
  disconnectNote: null,
};

const EXPECTED: Readonly<Record<string, Decisions>> = {
  bluesky: { ...NONE, followers: true },
  discord: { ...NONE, disconnectNote: m.channels_disconnect_discord() },
  discord_bot: { ...NONE, disconnectNote: m.channels_disconnect_discord_bot() },
  facebook: { ...NONE, insights: true },
  instagram: { ...NONE, insights: true, followers: true },
  linkedin: NONE,
  mastodon: { ...NONE, followers: true },
  pinterest: NONE,
  telegram: { ...NONE, chat: true, disconnectNote: m.channels_disconnect_telegram() },
  threads: { ...NONE, insights: true, followers: true },
  tiktok: { ...NONE, consent: true },
  x_com: NONE,
  youtube: { ...NONE, followers: true, disconnectNote: m.channels_disconnect_google() },
};

function disconnectNote(provider: string): string | null {
  const ui = providerUi(provider);
  if (ui.googleGrant === true) return m.channels_disconnect_google();
  if (ui.removesWebhook === true) return m.channels_disconnect_discord();
  if (ui.botStays === true) return m.channels_disconnect_discord_bot();
  if (ui.botAdmin === true) return m.channels_disconnect_telegram();
  return null;
}

function decisionsOf(provider: string): Decisions {
  const ui = providerUi(provider);
  return {
    chat: ui.chat === true,
    insights: ui.insights === true,
    consent: ui.consent === true,
    followers: ui.followers === true,
    disconnectNote: disconnectNote(provider),
  };
}

describe('what the web decides per provider', () => {
  it('covers every provider it knows', () => {
    expect([...knownProviders()].sort()).toEqual(Object.keys(EXPECTED).sort());
  });

  for (const provider of knownProviders()) {
    it(`keeps the ${provider} decisions`, () => {
      expect(decisionsOf(provider)).toEqual(EXPECTED[provider]);
    });
  }
});
