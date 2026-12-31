// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, clearToasts, warmUp } from '../../composer/compose/testing.tsx';
import {
  CHANGE,
  card,
  dialog,
  flip,
  givePassword,
  OFF,
  ON,
  PASSWORD,
  press,
  show,
  typeDays,
} from './testing.tsx';

afterEach(() => {
  cleanup();
  clearToasts();
});

warmUp(async () => {
  show(ON);
  await screen.findByRole('region', { name: 'Video files' }, COLD);
});

const CHANGED = /^This setting was changed in the meantime, so nothing was saved/;
const ASKED = 'Deleting video files needs your password.';

type Shown = ReturnType<typeof show>;

const reads = ({ queryClient }: Shown) =>
  act(() => queryClient.invalidateQueries({ queryKey: ['media', 'ws_1'] }));

const isOn = () => screen.getByRole('switch').getAttribute('aria-checked');
const page = async () => (await card('Video files')).parentElement;
const changedMeanwhile = async () =>
  within(await card('After publishing')).findByText(CHANGED, { selector: '[role="alert"]' });

describe('days saved on a page that someone else has overtaken', () => {
  it('don’t turn the deleting on again', async () => {
    const { server, writes } = show(ON);
    await typeDays('7');
    server.clearing = OFF;
    await press('Save');
    await changedMeanwhile();
    await waitFor(() => expect(isOn()).toBe('false'));
    expect(server.clearing.clearAfterDays).toBeNull();
    expect(writes()).toEqual([CHANGE]);
    expect(document.activeElement).toBe(await page());
  });

  it('aren’t taken for more days than they are', async () => {
    const { server } = show({ ...ON, clearAfterDays: 7 });
    await typeDays('14');
    server.clearing = { ...ON, clearAfterDays: 60 };
    await press('Save');
    await changedMeanwhile();
    await waitFor(() => expect(screen.getByRole('spinbutton')).toHaveProperty('value', '60'));
    expect(server.clearing.clearAfterDays).toBe(60);
    await typeDays('14');
    expect(screen.getByText(/8 videos/, { selector: 'form [role="status"]' })).toBeDefined();
    await press('Save');
    await screen.findByText('Video files are now deleted 14 days after publishing');
    expect(screen.queryByText(CHANGED)).toBeNull();
  });

  it('stay while somebody is typing them, and are measured against the new ones', async () => {
    const shown = show({ ...ON, clearAfterDays: 7 });
    await typeDays('14');
    shown.server.clearing = { ...ON, clearAfterDays: 60 };
    await reads(shown);
    await screen.findByText(/8 videos/, { selector: 'form [role="status"]' });
    expect(screen.getByRole('spinbutton')).toHaveProperty('value', '14');
    await press('Save');
    await screen.findByText('Video files are now deleted 14 days after publishing');
  });

  it('stay when a lost change turns out to have worked', async () => {
    const shown = show(ON);
    await typeDays('7');
    shown.server.refuse = () => {
      throw new TypeError('Failed to fetch');
    };
    await press('Save');
    await within(await card('After publishing')).findByRole('alert');
    await typeDays('21');
    shown.server.refuse = null;
    shown.server.clearing = { ...ON, clearAfterDays: 7 };
    await reads(shown);
    await press('Save');
    await screen.findByText('Video files are now deleted 21 days after publishing');
    expect(shown.server.bodies.at(-1)).toEqual({ clearAfterDays: 21, expectedDays: 7 });
  });

  it('are saved when they are the same as the other person’s', async () => {
    const { server } = show(ON);
    await typeDays('60');
    server.clearing = { ...ON, clearAfterDays: 60 };
    await press('Save');
    await screen.findByText('Video files are now deleted 60 days after publishing');
  });
});

describe('the question for the password', () => {
  it('goes when someone else has turned the deleting on, and doesn’t come back', async () => {
    const shown = show(OFF);
    const { server, writes } = shown;
    server.confirmed = false;
    await flip();
    await dialog();
    await press('Turn on');
    await screen.findByText(ASKED);
    server.clearing = { ...ON, clearAfterDays: 365 };
    await reads(shown);
    await changedMeanwhile();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('switch'));
    server.clearing = OFF;
    await reads(shown);
    await waitFor(() => expect(isOn()).toBe('false'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(writes()).toEqual([CHANGE]);
  });

  it('goes when someone else has turned it off, and leaves the focus on the page', async () => {
    const shown = show(ON);
    shown.server.confirmed = false;
    await typeDays('7');
    await press('Save');
    await screen.findByText(ASKED);
    shown.server.clearing = OFF;
    await reads(shown);
    await changedMeanwhile();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(await page());
  });

  it('goes without a word when someone else has done the same', async () => {
    const shown = show(OFF);
    shown.server.confirmed = false;
    await flip();
    await dialog();
    await press('Turn on');
    await screen.findByText(ASKED);
    shown.server.clearing = { ...ON, clearAfterDays: 30 };
    await reads(shown);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(isOn()).toBe('true');
    expect(screen.queryByRole('alert')).toBeNull();
    shown.server.clearing = { ...ON, clearAfterDays: 60 };
    await reads(shown);
    await waitFor(() => expect(screen.getByRole('spinbutton')).toHaveProperty('value', '60'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('comes again for the next change, and the message goes', async () => {
    const shown = show(ON);
    const { server } = shown;
    server.confirmed = false;
    await typeDays('7');
    await press('Save');
    await screen.findByText(ASKED);
    server.clearing = { ...ON, clearAfterDays: 60 };
    await reads(shown);
    await changedMeanwhile();
    await typeDays('7');
    await press('Save');
    await screen.findByText(ASKED);
    expect(screen.queryByText(CHANGED)).toBeNull();
    await givePassword();
    await screen.findByText('Video files are now deleted 7 days after publishing');
  });

  it('saves nothing when the page hasn’t seen the other person’s change yet', async () => {
    const { server, writes } = show(OFF);
    server.confirmed = false;
    await flip();
    await dialog();
    await press('Turn on');
    await screen.findByText(ASKED);
    server.clearing = { ...ON, clearAfterDays: 365 };
    await givePassword();
    await changedMeanwhile();
    expect(server.clearing.clearAfterDays).toBe(365);
    expect(writes()).toEqual([CHANGE, PASSWORD, CHANGE]);
  });
});

describe('the notice after a restore', () => {
  const PAUSED = { ...ON, needsConfirmation: true, nextClearsOn: null };

  it('says that nothing is deleted when someone else has turned it off', async () => {
    const { server } = show(PAUSED);
    await card('Deleting is paused after a restore');
    server.clearing = OFF;
    await press('Go on deleting');
    await screen.findByText("Video files aren't deleted any more");
    expect(screen.queryByText(/^Deleting goes on/)).toBeNull();
    expect(isOn()).toBe('false');
  });

  it('leaves the focus on the page, also when only the answer got lost', async () => {
    const { server } = show(PAUSED);
    server.lose = true;
    await press('Go on deleting');
    await waitFor(() => expect(screen.queryByRole('region', { name: /paused/ })).toBeNull());
    expect(document.activeElement).toBe(await page());
  });

  it('keeps the focus on its button while the answer is on the way', async () => {
    const { server, writes } = show(PAUSED);
    const button = await screen.findByRole('button', { name: 'Go on deleting' });
    const { promise, resolve } = Promise.withResolvers<void>();
    server.wait = promise;
    await press('Go on deleting');
    await waitFor(() => expect(button.getAttribute('aria-disabled')).toBe('true'));
    expect(button).toHaveProperty('disabled', false);
    await press('Go on deleting');
    expect(fireEvent.keyDown(button, { key: 'Enter', repeat: true })).toBe(false);
    resolve();
    await screen.findByText(/^Deleting goes on/);
    expect(writes()).toHaveLength(1);
  });
});
