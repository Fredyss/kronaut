import { Button, CheckField } from '@kronaut/ui';
import { type FormEvent, useState } from 'react';
import { m as integrationsText } from '../../../i18n/integrations.ts';
import { AccessFields } from '../access-fields.tsx';
import type { Access } from '../draft.ts';
import { keyErrors } from '../errors.ts';
import { scopeLabel } from '../scopes.ts';
import { leaveTo } from './leave.ts';
import {
  type ConsentBody,
  type ConsentRequest,
  type Problem,
  problemOf,
  useAllow,
} from './requests.ts';
import type { AuthorizeRequest } from './search.ts';

const ALWAYS = 'posts:read';

interface Choice {
  readonly scopes: ReadonlySet<string>;
  readonly access: Access;
  readonly brandIds: ReadonlySet<string>;
  readonly accountIds: ReadonlySet<string>;
}

function bodyOf(request: AuthorizeRequest, choice: Choice): ConsentBody {
  const { query } = request;
  const restricted = choice.access === 'restricted';
  return {
    client_id: query.client_id,
    redirect_uri: query.redirect_uri,
    resource: query.resource,
    ...(query.response_type === undefined ? {} : { response_type: query.response_type }),
    ...(query.code_challenge === undefined ? {} : { code_challenge: query.code_challenge }),
    ...(query.code_challenge_method === undefined
      ? {}
      : { code_challenge_method: query.code_challenge_method }),
    ...(query.state === undefined ? {} : { state: query.state }),
    scopes: [...choice.scopes],
    resourceScope: choice.access,
    ...(restricted
      ? {
          access: {
            brandIds: [...choice.brandIds],
            locationIds: [],
            accountIds: [...choice.accountIds],
          },
        }
      : {}),
  };
}

interface ConsentFormProps {
  readonly request: AuthorizeRequest;
  readonly described: ConsentRequest;
  onProblem(problem: Problem): void;
}

export function ConsentForm({ request, described, onProblem }: ConsentFormProps) {
  const [choice, setChoice] = useState<Choice>({
    scopes: new Set([ALWAYS, ...described.checkedScopes]),
    access: 'workspace',
    brandIds: new Set(),
    accountIds: new Set(),
  });
  const allow = useAllow(request.workspaceId);
  const errors = allow.error === null ? {} : keyErrors(allow.error);
  const change = (next: Partial<Choice>) => setChoice((current) => ({ ...current, ...next }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    allow.mutate(bodyOf(request, choice), {
      onError: (error) => {
        const problem = problemOf(error);
        if (problem !== null) onProblem(problem);
      },
    });
  };
  const busy = allow.isPending || allow.isSuccess;
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <fieldset disabled={busy} className="contents">
        <CheckField
          label={integrationsText.integrations_consent_scopes()}
          hint={integrationsText.integrations_consent_scopes_hint()}
          items={described.offeredScopes.map((id) => ({
            id,
            name: scopeLabel(id),
            hint: id,
            disabled: id === ALWAYS,
          }))}
          checked={choice.scopes}
          error={errors.scopes}
          onChange={(scopes) => change({ scopes: new Set([ALWAYS, ...scopes]) })}
        />
        <AccessFields
          workspaceId={request.workspaceId}
          access={choice.access}
          reach={choice}
          error={errors.access}
          onAccess={(access) => change({ access })}
          onChange={change}
        />
      </fieldset>
      <p role="alert" className="text-destructive text-sm empty:hidden">
        {errors.form}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => leaveTo(described.denyUrl)}
        >
          {integrationsText.integrations_consent_deny()}
        </Button>
        <Button type="submit" disabled={busy}>
          {integrationsText.integrations_consent_allow()}
        </Button>
      </div>
    </form>
  );
}
