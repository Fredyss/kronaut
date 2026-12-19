export type StdinSecret = 'app_secret' | 'client_secret' | 'bot_token';

export interface StdinLine {
  readonly secret: StdinSecret;
  readonly env: string;
}

export type SecretStdin =
  | readonly [StdinLine & { readonly secret: 'app_secret' }]
  | readonly [StdinLine & { readonly secret: 'client_secret' }]
  | readonly [
      StdinLine & { readonly secret: 'client_secret' },
      StdinLine & { readonly secret: 'bot_token' },
    ];

export interface ClientSecretRegistration {
  readonly kind: 'client_secret';
  readonly clientIdLabel: string;
  readonly clientIdPattern: RegExp;
  readonly stdin: SecretStdin;
  readonly lifecycleCallbacks?: 'meta';
}

export interface MetadataUrlRegistration {
  readonly kind: 'metadata_url';
  readonly document: string;
}

export type ProviderRegistration =
  | ClientSecretRegistration
  | { readonly kind: 'bot_token' }
  | { readonly kind: 'on_demand' }
  | MetadataUrlRegistration;

export type RegistrationKind = ProviderRegistration['kind'];
