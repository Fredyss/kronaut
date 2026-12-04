export const ONBOARDING_STEPS = [
  'channel',
  'apiKey',
  'agentDraft',
  'agentApproved',
  'agentPublished',
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export interface ChecklistStep {
  readonly id: OnboardingStep;
  readonly done: boolean;
  readonly current: boolean;
}

export interface Checklist {
  readonly steps: readonly ChecklistStep[];
  readonly doneCount: number;
  readonly allDone: boolean;
}

export function checklistSteps(progress: Readonly<Record<OnboardingStep, boolean>>): Checklist {
  const firstOpen = ONBOARDING_STEPS.find((id) => progress[id] !== true);
  const steps = ONBOARDING_STEPS.map((id) => ({
    id,
    done: progress[id] === true,
    current: id === firstOpen,
  }));
  const doneCount = steps.filter((step) => step.done).length;
  return { steps, doneCount, allDone: doneCount === ONBOARDING_STEPS.length };
}
