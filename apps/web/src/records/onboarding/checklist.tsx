import { Button, cn } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { type ReactNode, useId, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { isManager } from '../../base/api/me.ts';
import { Icon } from '../../base/ui/icon.tsx';
import { m as calendarText } from '../../i18n/calendar.ts';
import { fold, hide, isFolded, isHidden } from './hidden.ts';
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
      className={cn(
        'flex shrink-0 items-center gap-1.75 whitespace-nowrap text-[0.8125rem]',
        step.current ? 'font-medium' : 'text-muted-foreground',
      )}
    >
      {step.done ? (
        <>
          <Icon className="size-3.5 text-approved">
            <path d="M20 6 9 17l-5-5" />
          </Icon>
          <span className="sr-only">{calendarText.onboarding_done()}</span>
        </>
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            'size-3 shrink-0 rounded-full border-[1.5px]',
            step.current ? 'border-waiting' : 'border-ring',
          )}
        />
      )}
      {to === null ? (
        <span>{label}</span>
      ) : (
        <Link
          to={to}
          className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-foreground"
        >
          {label}
        </Link>
      )}
    </li>
  );
}

interface ChecklistProps {
  readonly workspaceId: string;
  readonly userId: string;
  readonly role: string;
}

export function OnboardingChecklist({ workspaceId, userId, role }: ChecklistProps): ReactNode {
  const client = useApiClient();
  const titleId = useId();
  const stepsId = useId();
  const [hidden, setHidden] = useState(() => isHidden(workspaceId, userId));
  const [folded, setFolded] = useState(() => isFolded(workspaceId, userId));
  const enabled = isManager(role) && !hidden;
  const progress = useQuery({ ...onboardingQuery(client, workspaceId), enabled });
  if (!enabled || progress.data === undefined) return null;
  const list = checklistSteps(progress.data);
  if (list.allDone) return null;
  const toggle = () => {
    setFolded(!folded);
    fold(workspaceId, userId, !folded);
  };
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-wrap items-center gap-x-4 border-b px-4 py-1.5 md:px-6 xl:flex-nowrap"
    >
      <div className="flex shrink-0 flex-wrap items-baseline gap-x-2.5 text-[0.8125rem] max-md:min-w-0 max-md:shrink max-md:grow max-md:basis-0">
        <h2 id={titleId} className="font-semibold">
          {calendarText.onboarding_title()}
        </h2>
        <p className="text-muted-foreground tabular-nums">
          {calendarText.onboarding_count({ done: list.doneCount })}
        </p>
      </div>
      <ol
        id={stepsId}
        className="flex min-w-0 items-center gap-x-4 overflow-x-auto py-1 max-xl:order-1 max-xl:w-full"
      >
        {list.steps
          .filter((step) => !folded || step.current)
          .map((step) => (
            <Step key={step.id} step={step} />
          ))}
      </ol>
      <div className="ml-auto flex items-center">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 text-muted-foreground"
          aria-expanded={!folded}
          aria-controls={stepsId}
          title={calendarText.onboarding_steps()}
          onClick={toggle}
        >
          <span className="max-md:sr-only xl:max-2xl:sr-only">
            {calendarText.onboarding_steps()}
          </span>
          <Icon className={cn('size-3.5 transition-transform', !folded && 'rotate-180')}>
            <path d="m6 9 6 6 6-6" />
          </Icon>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 text-muted-foreground"
          onClick={() => {
            setHidden(true);
            hide(workspaceId, userId);
          }}
        >
          {calendarText.onboarding_hide()}
        </Button>
      </div>
    </section>
  );
}
