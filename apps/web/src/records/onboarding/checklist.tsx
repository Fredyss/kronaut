import { Button } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { type ReactNode, useId, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { isManager } from '../../base/api/me.ts';
import { Icon } from '../../base/ui/icon.tsx';
import { m as calendarText } from '../../i18n/calendar.ts';
import { hide, isHidden } from './hidden.ts';
import { onboardingQuery } from './queries.ts';
import { type ChecklistStep, checklistSteps, type OnboardingStep } from './steps.ts';

const LABEL: Record<OnboardingStep, () => string> = {
  channel: calendarText.onboarding_channel,
  apiKey: calendarText.onboarding_api_key,
  agentDraft: calendarText.onboarding_agent_draft,
  agentApproved: calendarText.onboarding_agent_approved,
  agentPublished: calendarText.onboarding_agent_published,
};

const LINK: Record<OnboardingStep, '/channels' | '/settings/api-keys' | '/inbox' | null> = {
  channel: '/channels',
  apiKey: '/settings/api-keys',
  agentDraft: '/settings/api-keys',
  agentApproved: '/inbox',
  agentPublished: null,
};

function Step({ step }: { readonly step: ChecklistStep }): ReactNode {
  const label = LABEL[step.id]();
  const to = LINK[step.id];
  return (
    <li
      aria-current={step.current ? 'step' : undefined}
      className={`flex items-center gap-2 text-sm ${step.current ? 'font-medium' : ''}`}
    >
      {step.done ? (
        <>
          <Icon className="size-4 text-primary">
            <path d="M20 6 9 17l-5-5" />
          </Icon>
          <span className="sr-only">{calendarText.onboarding_done()}</span>
        </>
      ) : (
        <span aria-hidden="true" className="size-4 shrink-0 rounded-full border" />
      )}
      {to === null ? (
        <span>{label}</span>
      ) : (
        <Link to={to} className="underline-offset-4 hover:underline">
          {label}
        </Link>
      )}
    </li>
  );
}

export function OnboardingChecklist({
  workspaceId,
  userId,
  role,
}: {
  readonly workspaceId: string;
  readonly userId: string;
  readonly role: string;
}): ReactNode {
  const client = useApiClient();
  const titleId = useId();
  const [hidden, setHidden] = useState(() => isHidden(workspaceId, userId));
  const enabled = isManager(role) && !hidden;
  const progress = useQuery({ ...onboardingQuery(client, workspaceId), enabled });
  if (!enabled || progress.data === undefined) return null;
  const list = checklistSteps(progress.data);
  if (list.allDone) return null;
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="font-semibold">
            {calendarText.onboarding_title()}
          </h2>
          <p className="text-muted-foreground text-sm">
            {calendarText.onboarding_count({ done: list.doneCount })}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setHidden(true);
            hide(workspaceId, userId);
          }}
        >
          {calendarText.onboarding_hide()}
        </Button>
      </div>
      <ol className="flex flex-col gap-2">
        {list.steps.map((step) => (
          <Step key={step.id} step={step} />
        ))}
      </ol>
    </section>
  );
}
