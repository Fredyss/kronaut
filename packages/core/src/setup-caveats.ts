export const SETUP_CAVEAT_KINDS = [
  'app_review',
  'business_verification',
  'paid_usage',
  'test_mode_token_expiry',
  'legal_entity',
  'login_availability',
  'trial_access',
] as const;
export type SetupCaveatKind = (typeof SETUP_CAVEAT_KINDS)[number];

export interface SetupCaveat {
  readonly kind: SetupCaveatKind;
  readonly checked: string;
}
