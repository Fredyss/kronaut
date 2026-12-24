import { errorCode } from '../../base/api/errors.ts';
import { byPathAndCode, type FieldErrors, fieldErrors } from '../../base/api/field-errors.ts';
import { m as settingsText } from '../../i18n/settings.ts';

type Field = 'baseUrl' | 'domain' | 'apiKey';

export type ShortenerErrors = FieldErrors<Field>;

const FIELD_ERRORS = byPathAndCode<Field>({
  'body.baseUrl:base_url_invalid': [
    'baseUrl',
    () => settingsText.settings_short_links_base_url_invalid(),
  ],
  'body.baseUrl:shortener_unreachable': [
    'baseUrl',
    () => settingsText.settings_short_links_unreachable(),
  ],
  'body.domain:domain_invalid': [
    'domain',
    () => settingsText.settings_short_links_domain_invalid(),
  ],
  'body.apiKey:api_key_invalid': [
    'apiKey',
    () => settingsText.settings_short_links_api_key_invalid(),
  ],
  'body.apiKey:api_key_required': [
    'apiKey',
    () => settingsText.settings_short_links_api_key_required(),
  ],
  'body.apiKey:shortener_unauthorized': [
    'apiKey',
    () => settingsText.settings_short_links_unauthorized(),
  ],
});

export function shortenerErrors(error: unknown): ShortenerErrors {
  if (errorCode(error) === 'conflict')
    return { form: settingsText.settings_short_links_conflict() };
  return fieldErrors(error, FIELD_ERRORS);
}
