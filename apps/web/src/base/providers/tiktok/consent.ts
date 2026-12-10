import type { ChannelsLiveOptionsResponse } from '@kronaut/sdk';

export type LiveOptions = ChannelsLiveOptionsResponse;

export type Interaction = 'allowComment' | 'allowDuet' | 'allowStitch';

export const INTERACTIONS: readonly Interaction[] = ['allowComment', 'allowDuet', 'allowStitch'];

export const ONLY_ME = 'SELF_ONLY';

export interface TiktokConsent {
  readonly privacyLevel: string;
  readonly allowComment: boolean;
  readonly allowDuet: boolean;
  readonly allowStitch: boolean;
  readonly disclosure: { readonly yourBrand: boolean; readonly brandedContent: boolean };
}

export interface ConsentChoices {
  readonly privacyLevel: string | null;
  readonly allowComment: boolean;
  readonly allowDuet: boolean;
  readonly allowStitch: boolean;
  readonly disclose: boolean;
  readonly yourBrand: boolean;
  readonly brandedContent: boolean;
}

export const NO_CHOICES: ConsentChoices = {
  privacyLevel: null,
  allowComment: false,
  allowDuet: false,
  allowStitch: false,
  disclose: false,
  yourBrand: false,
  brandedContent: false,
};

export interface PrivacyOption {
  readonly value: string;
  readonly label: string;
}

// An app TikTok hasn't audited may post only as "Only me" (ADR-0087).
export function privacyOptions(live: LiveOptions): readonly PrivacyOption[] {
  const offered = live.options.privacyLevel ?? [];
  return live.appReviewed ? offered : offered.filter((option) => option.value === ONLY_ME);
}

export function isTurnedOff(live: LiveOptions, interaction: Interaction): boolean {
  return live.disabled.includes(interaction);
}

export function brandedContent(choices: ConsentChoices): boolean {
  return choices.disclose && choices.brandedContent;
}

export function disclosureMissing(choices: ConsentChoices): boolean {
  return choices.disclose && !choices.yourBrand && !choices.brandedContent;
}

export function brandedBlocked(choices: ConsentChoices, live: LiveOptions): boolean {
  return !live.appReviewed || choices.privacyLevel === ONLY_ME;
}

function interactions(choices: ConsentChoices, live: LiveOptions) {
  const allowed = (interaction: Interaction) =>
    choices[interaction] && !isTurnedOff(live, interaction);
  return {
    allowComment: allowed('allowComment'),
    allowDuet: allowed('allowDuet'),
    allowStitch: allowed('allowStitch'),
  };
}

export function consentFrom(
  choices: ConsentChoices,
  live: LiveOptions | undefined,
): TiktokConsent | null {
  if (live === undefined || choices.privacyLevel === null) return null;
  const { privacyLevel } = choices;
  if (!privacyOptions(live).some((option) => option.value === privacyLevel)) return null;
  if (disclosureMissing(choices)) return null;
  if (brandedContent(choices) && brandedBlocked(choices, live)) return null;
  return {
    privacyLevel,
    ...interactions(choices, live),
    disclosure: {
      yourBrand: choices.disclose && choices.yourBrand,
      brandedContent: brandedContent(choices),
    },
  };
}
