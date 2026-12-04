import { describe, expect, it } from 'vitest';
import { checklistSteps, ONBOARDING_STEPS } from './steps.ts';

const none = {
  channel: false,
  apiKey: false,
  agentDraft: false,
  agentApproved: false,
  agentPublished: false,
};

describe('checklistSteps', () => {
  it('copies done, counts it and marks the first open step current', () => {
    const list = checklistSteps({ ...none, channel: true, agentDraft: true });
    expect(list.steps.map((step) => step.id)).toEqual([...ONBOARDING_STEPS]);
    expect(list.steps.map((step) => step.done)).toEqual([true, false, true, false, false]);
    expect(list.steps.filter((step) => step.current).map((step) => step.id)).toEqual(['apiKey']);
    expect(list.doneCount).toBe(2);
    expect(list.allDone).toBe(false);
  });

  it('has no current step when every step is done', () => {
    const list = checklistSteps({
      channel: true,
      apiKey: true,
      agentDraft: true,
      agentApproved: true,
      agentPublished: true,
    });
    expect(list.allDone).toBe(true);
    expect(list.doneCount).toBe(5);
    expect(list.steps.some((step) => step.current)).toBe(false);
  });
});
