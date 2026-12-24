// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';
import { clearDrafts } from './drafts.ts';
import { start, verify } from './testing.tsx';

afterEach(() => {
  cleanup();
  clearDrafts();
});

warmUp(async () => {
  start('/review#good-token');
  await screen.findByText('Spring sale', {}, COLD);
});

describe('what an approval through the link covers', () => {
  it('offers neither a code nor a decision when the approval policy keeps reviewers out', async () => {
    const { state } = start('/review#good-token');
    state.policyAllows = false;
    await screen.findByText(/can't be approved or rejected through this link/);
    expect(screen.queryByRole('button', { name: 'Email me a code' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
    expect(screen.queryByText(/Your approval won't add a vote/)).toBeNull();
    expect(screen.getByLabelText('Add a comment')).toBeDefined();
  });

  it('keeps the code step when another post of the link can be decided', async () => {
    const { state } = start('/review#good-token');
    state.policyAllows = false;
    state.another = true;
    await screen.findByText(/can't be approved or rejected through this link/);
    expect(screen.getByRole('button', { name: 'Email me a code' })).toBeDefined();
    expect(screen.getAllByRole('button', { name: 'Approve' })).toHaveLength(1);
  });

  it('shows a decision already given without the policy note', async () => {
    const { state } = start('/review#good-token');
    state.policyAllows = false;
    state.decision = 'approve';
    await screen.findByText('You approved this post.');
    expect(screen.queryByText(/can't be approved or rejected/)).toBeNull();
  });

  it('lets a reviewer reject but not approve what the link creator sent for approval', async () => {
    const { state } = start('/review#good-token');
    state.creatorRequested = true;
    await verify();
    expect(screen.getByText(/Your approval wouldn't count here/)).toBeDefined();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Approve' }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Reject' }).disabled).toBe(false);
  });

  it.each([
    [null, 'This request sets no publishing time. The team picks one after the approval.'],
    [15, 'The team may move it by up to 15 minutes without asking again.'],
  ])('says what an approval binds when the tolerance is %s', async (toleranceMin, text) => {
    const { state } = start('/review#good-token');
    state.toleranceMin = toleranceMin;
    await screen.findByText(text);
  });

  it('says nothing about moving when the time is fixed', async () => {
    start('/review#good-token');
    await screen.findByText('Spring sale');
    expect(screen.queryByText(/The team may move it/)).toBeNull();
    expect(screen.queryByText(/network settings/)).toBeNull();
    expect(screen.queryByText(/isn't part of this approval/)).toBeNull();
  });

  it('says that the approval also covers settings the page does not show', async () => {
    const { state } = start('/review#good-token');
    state.hasUnseenSettings = true;
    await screen.findByText(/also covers network settings/);
  });

  it('gives the more precise settings warning alone when there is one', async () => {
    const { state } = start('/review#good-token');
    state.hasUnseenSettings = true;
    state.oddSettings = true;
    await screen.findByText(/contain or may contain a link or hidden characters/);
    expect(screen.queryByText(/also covers network settings/)).toBeNull();
  });

  it('says when an attached image cannot be shown', async () => {
    const { state } = start('/review#good-token');
    state.lostImage = true;
    await screen.findByText("This image can't be shown here.");
  });

  it('does not speak of an approval on a link that only comments', async () => {
    const { state } = start('/review#good-token');
    state.canDecide = false;
    state.covers = ['dst_2'];
    await screen.findByText('Spring sale');
    expect(screen.queryByText(/isn't part of this approval/)).toBeNull();
  });

  it('marks a channel the approval does not cover', async () => {
    const { state } = start('/review#good-token');
    state.covers = ['dst_2'];
    await screen.findByText(/isn't part of this approval/);
  });

  it('shows the alt text that goes out with the media', async () => {
    start('/review#good-token');
    await screen.findByText("Text for people who can't see it: Shop tour");
  });
});
