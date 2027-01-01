// @vitest-environment happy-dom
import { onlineManager } from '@tanstack/react-query';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, clearToasts, warmUp } from '../../composer/compose/testing.tsx';
import {
  afterTheSamePress,
  CHANGE,
  CONFIRM,
  card,
  dialog,
  flip,
  givePassword,
  OFF,
  ON,
  PASSWORD,
  press,
  pressEnter,
  show,
  typeDays,
} from './testing.tsx';

afterEach(() => {
  onlineManager.setOnline(true);
  cleanup();
  clearToasts();
});

warmUp(async () => {
  show(OFF);
  await screen.findByRole('region', { name: 'Video files' }, COLD);
});

const control = () => screen.getByRole('switch');
const isOn = () => control().getAttribute('aria-checked');

describe('a second press', () => {
  it('on "Turn on" doesn’t turn it off again', async () => {
    const { writes } = show(OFF);
    await flip();
    await dialog();
    await press('Turn on');
    await waitFor(() => expect(document.activeElement).toBe(control()));
    fireEvent.click(control());
    await screen.findByText('Video files are now deleted 30 days after publishing');
    expect(writes()).toEqual([CHANGE]);
    expect(isOn()).toBe('true');
  });

  it('on the button of the password doesn’t turn it off again', async () => {
    const { server, writes } = show(OFF);
    server.confirmed = false;
    await flip();
    await dialog();
    await press('Turn on');
    await givePassword();
    await waitFor(() => expect(document.activeElement).toBe(control()));
    fireEvent.click(control());
    await screen.findByText('Video files are now deleted 30 days after publishing');
    expect(writes()).toEqual([CHANGE, PASSWORD, CHANGE]);
  });

  it('on the switch that turns it off doesn’t ask at once whether to turn it on', async () => {
    show(ON);
    await flip();
    await waitFor(() => expect(isOn()).toBe('false'));
    fireEvent.click(control());
    await screen.findByText("Video files aren't deleted any more");
    expect(screen.queryByRole('dialog')).toBeNull();
    await flip();
    expect(await dialog()).toBeDefined();
  });

  it('is greyed out for as long as it does nothing', async () => {
    show(ON);
    await flip();
    await waitFor(() => expect(isOn()).toBe('false'));
    expect(control().getAttribute('aria-disabled')).toBe('true');
    expect(control().className).toContain('aria-disabled:opacity-50');
    await waitFor(() => expect(control().getAttribute('aria-disabled')).toBe('false'), {
      timeout: 3000,
    });
  });

  it('on "Not now" doesn’t ask again, and half a second later the switch does', async () => {
    show(OFF);
    await flip();
    await dialog();
    await press('Not now');
    await waitFor(() => expect(document.activeElement).toBe(control()));
    fireEvent.click(control());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(control().getAttribute('aria-disabled')).toBe('false');
    await afterTheSamePress();
    fireEvent.click(control());
    expect(await dialog()).toBeDefined();
  });

  it('doesn’t ask again while Enter is held down on "Not now", however late the key repeats', async () => {
    show(OFF);
    await flip();
    await dialog();
    await press('Not now');
    await waitFor(() => expect(document.activeElement).toBe(control()));
    await afterTheSamePress();
    pressEnter(control(), { repeat: true });
    expect(screen.queryByRole('dialog')).toBeNull();
    pressEnter(control());
    expect(await dialog()).toBeDefined();
  });
});

it('turns it off after a lost answer, also when someone else has turned it on since', async () => {
  const { server, queryClient } = show(ON);
  await card('After publishing');
  server.lose = true;
  await flip();
  await within(await card('After publishing')).findByRole('alert');
  await waitFor(() => expect(isOn()).toBe('false'));
  server.clearing = ON;
  await queryClient.invalidateQueries({ queryKey: ['media', 'ws_1'] });
  await waitFor(() => expect(isOn()).toBe('true'));
  await flip();
  await screen.findByText("Video files aren't deleted any more");
  expect(server.clearing.clearAfterDays).toBeNull();
}, 10_000);

describe('without a connection', () => {
  function cut(server: ReturnType<typeof show>['server']): void {
    server.refuse = () => {
      throw new TypeError('Failed to fetch');
    };
    act(() => onlineManager.setOnline(false));
  }

  async function backOnline(server: ReturnType<typeof show>['server']): Promise<void> {
    server.refuse = null;
    act(() => onlineManager.setOnline(true));
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  }

  it('says that the numbers are old, and that it didn’t work, and the question can be left', async () => {
    const { server, writes } = show(OFF);
    await card('After publishing');
    cut(server);
    await flip();
    const asked = within(await dialog());
    expect(asked.getByText(/^Kronaut couldn't count the videos/)).toBeDefined();
    await press('Turn on');
    await asked.findByRole('alert');
    await press('Not now');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await backOnline(server);
    expect(writes()).toEqual([CHANGE]);
    expect(server.clearing.clearAfterDays).toBeNull();
  });

  it('doesn’t send the password later by itself, and what it was asked for with it', async () => {
    const { server, writes } = show(OFF);
    server.confirmed = false;
    await flip();
    await dialog();
    await press('Turn on');
    await screen.findByText('Deleting video files needs your password.');
    cut(server);
    await givePassword();
    await within(screen.getByRole('dialog')).findByRole('alert');
    await backOnline(server);
    expect(writes()).toEqual([CHANGE, PASSWORD]);
    expect(isOn()).toBe('false');
  });

  it('says that "Go on deleting" didn’t work, and doesn’t send it later', async () => {
    const { server, writes } = show({ ...ON, needsConfirmation: true, nextClearsOn: null });
    const paused = within(await card('Deleting is paused after a restore'));
    cut(server);
    await press('Go on deleting');
    await paused.findByRole('alert');
    await backOnline(server);
    expect(writes()).toEqual([CONFIRM]);
    expect(server.clearing.needsConfirmation).toBe(true);
  });

  it('can be left when the connection is lost while the page reads the numbers again', async () => {
    const { server } = show(OFF);
    await flip();
    const asked = within(await dialog());
    await asked.findByText(/8 videos/);
    server.refuse = () => {
      server.wait = new Promise(() => undefined);
      throw new TypeError('Failed to fetch');
    };
    await press('Turn on');
    await asked.findByRole('alert');
    await press('Not now');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('while publishing is paused on the server', () => {
  const NOTHING = /^Saved\. Nothing is deleted while publishing is paused/;

  it('promises no days that are counted from now', async () => {
    show({ ...OFF, publishingPaused: true });
    await flip();
    const asked = within(await dialog());
    expect(asked.getByText(/so the days are counted only once it goes on/)).toBeDefined();
    expect(asked.queryByText(/^The days are counted from now/)).toBeNull();
    await press('Turn on');
    await screen.findByText(NOTHING);
    expect(isOn()).toBe('true');
  });

  it('says that fewer days count only once it goes on', async () => {
    show({ ...ON, publishingPaused: true });
    await typeDays('7');
    const fewer = screen.getByText(/^The days a video has waited already count. 8 videos/);
    expect(fewer.textContent).toContain('lose their files 24 hours after publishing goes on again');
  });

  it('doesn’t say that deleting goes on', async () => {
    show({ ...ON, publishingPaused: true, needsConfirmation: true, nextClearsOn: null });
    await press('Go on deleting');
    await screen.findByText(NOTHING);
    expect(screen.queryByText(/^Deleting goes on/)).toBeNull();
  });
});
