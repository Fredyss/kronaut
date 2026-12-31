// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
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
  refusal,
  rows,
  show,
  typeDays,
} from './testing.tsx';

afterEach(() => {
  cleanup();
  clearToasts();
});

warmUp(async () => {
  show(OFF);
  await screen.findByRole('region', { name: 'Video files' }, COLD);
});

const noDialog = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

describe('the numbers', () => {
  it('say what the videos take and how much would go, but no date while nothing is deleted', async () => {
    show(OFF);
    expect(await rows('Video files')).toEqual(['Stored now', 'Not needed any more']);
    const region = within(await card('Video files'));
    expect(region.getByText('12 videos, 4.7 GB')).toBeDefined();
    expect(region.getByText('8 videos, 3.1 GB')).toBeDefined();
    expect(region.queryByText('Next deletion')).toBeNull();
  });

  it('are written the way the language writes them', async () => {
    show({ ...OFF, stored: { count: 1234, bytes: 1_234_000_000_000 } });
    const region = within(await card('Video files'));
    expect(region.getByText('1,234 videos, 1.2 TB')).toBeDefined();
  });

  it('name the next date once deleting is on', async () => {
    show(ON);
    const region = within(await card('Video files'));
    expect(region.getByText('Next deletion')).toBeDefined();
    expect(region.getByText('Jan 14, 2030 at the earliest')).toBeDefined();
  });

  it('say that no video waits', async () => {
    const none = { count: 0, bytes: 0 };
    show({ ...ON, clearable: none, nextClearsOn: null });
    const region = within(await card('Video files'));
    expect(region.getByText('None')).toBeDefined();
    expect(region.getByText('Nothing is waiting to be deleted')).toBeDefined();
  });

  it('say that the date is still to come right after a change', async () => {
    show({ ...ON, nextClearsOn: null });
    const region = within(await card('Video files'));
    expect(region.getByText('The date is set within an hour')).toBeDefined();
    expect(region.queryByText('Nothing is waiting to be deleted')).toBeNull();
  });

  it.each([null, '2030-01-14T10:00:00.000Z'])(
    'promise no date while publishing is paused on the server: %s',
    async (nextClearsOn) => {
      show({ ...ON, nextClearsOn, publishingPaused: true });
      const region = within(await card('Video files'));
      expect(region.getByText(/^Nothing is deleted while publishing is paused/)).toBeDefined();
      expect(region.queryByText(/within an hour|at the earliest/)).toBeNull();
    },
  );

  it.each(['editor', 'viewer'])('are not there for the role %s', async (role) => {
    const { server } = show(ON, role);
    expect(
      await screen.findByText('Only owners and admins can see and change this.'),
    ).toBeDefined();
    expect(screen.queryByRole('switch')).toBeNull();
    expect(server.calls.filter((call) => call.endsWith('/media-clearing'))).toEqual([]);
  });

  it('say so when they can’t be read', async () => {
    const { server } = show(OFF);
    server.unread = true;
    await screen.findByRole('heading', { name: 'Storage' });
    expect(await screen.findByRole('alert')).toBeDefined();
    expect(screen.queryByRole('switch')).toBeNull();
  });
});

describe('turning the deleting on', () => {
  it('reads the numbers again, shows them and says what it means before it sends anything', async () => {
    const { server, writes } = show(OFF, 'admin');
    await card('After publishing');
    server.clearing = { ...OFF, clearable: { count: 1, bytes: 900_000_000 } };
    await flip();
    const asked = within(await dialog());
    await asked.findByText(
      "Right now 1 video isn't needed any more (900 MB). Its file goes first.",
    );
    expect(asked.getByText(/^Deleted means gone/)).toBeDefined();
    expect(asked.getByText(/^The thumbnail, the post, its text and its links stay/)).toBeDefined();
    expect(asked.getByText(/nothing is deleted in the first 24 hours/)).toBeDefined();
    expect(asked.getByRole('spinbutton')).toHaveProperty('value', '30');
    expect(writes()).toEqual([]);
    expect(screen.getByRole('switch', { hidden: true }).getAttribute('aria-checked')).toBe('false');
  });

  it('begins at its heading, so a second Enter on the switch answers nothing', async () => {
    show(OFF);
    await flip();
    const asked = within(await dialog());
    expect(document.activeElement).toBe(asked.getByRole('heading'));
  });

  it('says that the numbers are still being read, or that they can’t be', async () => {
    const { server } = show(OFF);
    await card('After publishing');
    let answer = (_: unknown) => {};
    server.wait = new Promise((resolve) => {
      answer = resolve;
    });
    server.unread = true;
    await flip();
    const asked = within(await dialog());
    await asked.findByText(/^Kronaut is counting the videos/);
    expect(asked.queryByText(/8 videos/)).toBeNull();
    answer(null);
    await asked.findByText(/^Kronaut couldn't count the videos/);
    expect(asked.queryByText(/8 videos/)).toBeNull();
  });

  it('stays while its answer is on the way, because nobody can take that back', async () => {
    const { server } = show(OFF);
    await flip();
    await within(await dialog()).findByText(/8 videos/);
    let answer = (_: unknown) => {};
    server.wait = new Promise((resolve) => {
      answer = resolve;
    });
    await press('Turn on');
    const back = await screen.findByRole('button', { name: 'Not now' });
    await waitFor(() => expect(back.getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(back);
    fireEvent(await dialog(), new Event('cancel', { cancelable: true }));
    expect(await dialog()).toBeDefined();
    answer(null);
    await screen.findByText('Video files are now deleted 30 days after publishing');
    await noDialog();
  });

  it('says when there is no video to delete yet', async () => {
    show({ ...OFF, clearable: { count: 0, bytes: 0 } });
    await flip();
    await within(await dialog()).findByText(/there is no video whose file could be deleted/);
  });

  it('sends the days, shows the answer and says so', async () => {
    const { server } = show(OFF);
    await flip();
    await typeDays('7');
    await press('Turn on');
    await screen.findByText('Video files are now deleted 7 days after publishing');
    expect(server.bodies).toEqual([{ clearAfterDays: 7, expectedDays: null }]);
    await noDialog();
    expect(document.activeElement).toBe(screen.getByRole('switch'));
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('spinbutton')).toHaveProperty('value', '7');
  });

  it('sends nothing for days it can’t use, and says which ones it takes', async () => {
    const { writes } = show(OFF);
    await flip();
    const days = await typeDays('366');
    expect(days.getAttribute('aria-invalid')).toBeNull();
    await press('Turn on');
    await screen.findByText('Enter a whole number from 1 to 365.');
    expect(days.getAttribute('aria-invalid')).toBe('true');
    expect(writes()).toEqual([]);
  });

  it('changes nothing when a person decides against it', async () => {
    const { writes } = show(OFF);
    await flip();
    await typeDays('7');
    await press('Not now');
    await noDialog();
    expect(writes()).toEqual([]);
    await afterTheSamePress();
    await flip();
    expect(within(await dialog()).getByRole('spinbutton')).toHaveProperty('value', '30');
  });

  it('asks for the password when the server wants it, then sends the same days', async () => {
    const { server, writes } = show(OFF);
    server.confirmed = false;
    await flip();
    await typeDays('7');
    await press('Turn on');
    await screen.findByText('Deleting video files needs your password.');
    expect(screen.queryByRole('dialog', { name: /^Delete video files/ })).toBeNull();
    await givePassword();
    await screen.findByText('Video files are now deleted 7 days after publishing');
    expect(writes()).toEqual([CHANGE, PASSWORD, CHANGE]);
    await noDialog();
    expect(document.activeElement).toBe(screen.getByRole('switch'));
  });

  it('comes back with the typed days when the password isn’t given', async () => {
    const { server, writes } = show(OFF);
    server.confirmed = false;
    await flip();
    await typeDays('7');
    await press('Turn on');
    await screen.findByText('Deleting video files needs your password.');
    await press('Not now');
    expect(within(await dialog()).getByRole('spinbutton')).toHaveProperty('value', '7');
    expect(writes()).toEqual([CHANGE]);
  });

  it('says why it was refused until the days change', async () => {
    const { server } = show(OFF);
    server.refuse = () => refusal(429, 'rate_limited');
    await flip();
    await press('Turn on');
    const asked = within(await dialog());
    await asked.findByRole('alert');
    expect(asked.getByRole('button', { name: 'Turn on' }).getAttribute('aria-disabled')).toBe(
      'false',
    );
    await typeDays('8');
    await waitFor(() => expect(asked.queryByRole('alert')).toBeNull());
  });

  it('closes when someone else has turned it on meanwhile', async () => {
    const { server } = show(OFF);
    await card('After publishing');
    server.clearing = ON;
    await flip();
    await waitFor(() =>
      expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true'),
    );
    await noDialog();
    expect(screen.getByRole('spinbutton')).toHaveProperty('value', '14');
    await flip();
    await screen.findByText("Video files aren't deleted any more");
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('while deleting is on', () => {
  const save = () => screen.getByRole('button', { name: 'Save' });

  it('saves other days, and says what a change does', async () => {
    const { server } = show(ON);
    await screen.findByText(/After a change, nothing is deleted for 24 hours/);
    expect(save().getAttribute('aria-disabled')).toBe('true');
    await typeDays('1');
    expect(save().getAttribute('aria-disabled')).toBe('false');
    save().focus();
    fireEvent.click(save());
    await screen.findByText('Video files are now deleted 1 day after publishing');
    expect(server.bodies).toEqual([{ clearAfterDays: 1, expectedDays: 14 }]);
    await waitFor(() => expect(save().getAttribute('aria-disabled')).toBe('true'));
    expect(document.activeElement).toBe(save());
  });

  it('says what fewer days do to the videos that wait already', async () => {
    show(ON);
    await typeDays('20');
    expect(screen.queryByText(/^The days a video has waited/)).toBeNull();
    await typeDays('7');
    const fewer = screen.getByText(/^The days a video has waited already count. 8 videos/);
    expect(fewer.textContent).toContain('lose their files after 24 hours, for good.');
    expect(save().getAttribute('aria-describedby')).toBe(fewer.id);
    await typeDays('366');
    expect(screen.queryByText(/^The days a video has waited/)).toBeNull();
  });

  it.each([
    ['no video waits', { clearable: { count: 0, bytes: 0 } }],
    ['every wait is to start again after a restore', { needsConfirmation: true }],
  ])('says nothing of fewer days when %s', async (_when, given) => {
    show({ ...ON, ...given });
    await typeDays('7');
    expect(screen.queryByText(/^The days a video has waited/)).toBeNull();
  });

  it('shows no old date once the days have changed, also when the new one can’t be read', async () => {
    const { server } = show(ON);
    expect(await screen.findByText('Jan 14, 2030 at the earliest')).toBeDefined();
    server.unread = true;
    await typeDays('1');
    fireEvent.click(save());
    expect(await screen.findByText('The date is set within an hour')).toBeDefined();
    expect(screen.queryByText('Jan 14, 2030 at the earliest')).toBeNull();
  });

  it('shows the days someone else has set meanwhile', async () => {
    const { server, queryClient } = show(ON);
    await card('After publishing');
    server.clearing = { ...ON, clearAfterDays: 90 };
    await queryClient.invalidateQueries({ queryKey: ['media', 'ws_1'] });
    await waitFor(() => expect(screen.getByRole('spinbutton')).toHaveProperty('value', '90'));
  });

  it('sends no days it can’t use', async () => {
    const { writes } = show(ON);
    await typeDays('0');
    fireEvent.click(save());
    await screen.findByText('Enter a whole number from 1 to 365.');
    expect(writes()).toEqual([]);
    await typeDays('60');
    fireEvent.click(save());
    await screen.findByText('Video files are now deleted 60 days after publishing');
    await typeDays('0');
    expect(screen.queryByText('Enter a whole number from 1 to 365.')).toBeNull();
  });

  it('asks for the password for other days', async () => {
    const { server, writes } = show(ON);
    server.confirmed = false;
    await typeDays('60');
    fireEvent.click(save());
    await screen.findByText('Deleting video files needs your password.');
    await givePassword();
    await screen.findByText('Video files are now deleted 60 days after publishing');
    expect(writes()).toEqual([CHANGE, PASSWORD, CHANGE]);
  });

  it('turns off at once', async () => {
    const { server } = show(ON);
    await flip();
    await screen.findByText("Video files aren't deleted any more");
    expect(document.activeElement).toBe(screen.getByRole('switch'));
    expect(server.bodies).toEqual([{ clearAfterDays: null }]);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('spinbutton')).toBeNull();
  });

  it('stays on and says why when turning off is refused', async () => {
    const { server } = show(ON);
    server.refuse = () => refusal(403, 'forbidden');
    await flip();
    await within(await card('After publishing')).findByRole('alert');
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
  });
});

describe('after a restore', () => {
  const PAUSED = { ...ON, needsConfirmation: true, nextClearsOn: null };

  it('says that deleting is paused and goes on only when a person says so', async () => {
    const { server, writes } = show(PAUSED);
    server.confirmed = false;
    await card('Deleting is paused after a restore');
    expect(screen.queryByText('Next deletion')).toBeNull();
    await press('Go on deleting');
    await screen.findByText('Deleting video files needs your password.');
    await givePassword();
    await screen.findByText('Deleting goes on, and every wait starts from the beginning');
    expect(writes()).toEqual([CONFIRM, PASSWORD, CONFIRM]);
    expect(screen.queryByRole('region', { name: /paused/ })).toBeNull();
  });

  it('says only that other days are saved, because deleting is still paused', async () => {
    show(PAUSED);
    await typeDays('7');
    await press('Save');
    await screen.findByText('The number of days is saved. Deleting is still paused.');
    expect(screen.queryByText(/^Video files are now deleted/)).toBeNull();
    expect(screen.getByRole('region', { name: /paused/ })).toBeDefined();
  });

  it('leaves the focus on the page when the notice goes', async () => {
    show(PAUSED);
    (await screen.findByRole('button', { name: 'Go on deleting' })).focus();
    await press('Go on deleting');
    await waitFor(() => expect(screen.queryByRole('region', { name: /paused/ })).toBeNull());
    expect(document.activeElement).toBe((await card('Video files')).parentElement);
  });

  it('says nothing about it otherwise', async () => {
    show(ON);
    await card('Video files');
    expect(screen.queryByRole('region', { name: /paused/ })).toBeNull();
  });
});

describe('the videos that stay', () => {
  it('are listed under their reason, each with a link into the library', async () => {
    const held = [
      {
        reason: 'kept' as const,
        count: 4,
        bytes: 1_200_000_000,
        videos: [
          { mediaId: 'media_1', name: 'A skater goes home' },
          { mediaId: 'media_2', name: null },
        ],
      },
      {
        reason: 'damaged' as const,
        count: 1,
        bytes: 5_000_000,
        videos: [{ mediaId: 'media_3', name: 'Broken' }],
      },
    ];
    show({ ...OFF, held });
    const region = within(await card('Videos that stay'));
    const kept = within(region.getByRole('region', { name: 'Kept' }));
    expect(kept.getByText('4 videos, 1.2 GB')).toBeDefined();
    expect(
      kept.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['A skater goes home', '/media?video=media_1'],
      ['Video without a name', '/media?video=media_2'],
    ]);
    expect(kept.getByText('and 2 more')).toBeDefined();
    const damaged = within(region.getByRole('region', { name: 'File damaged or missing' }));
    expect(damaged.getByText('1 video, 5 MB')).toBeDefined();
    expect(damaged.queryByText(/more$/)).toBeNull();
  });

  it('are listed in the language of the account', async () => {
    const reasons = [
      'kept',
      'damaged',
      'in_use',
      'repeats',
      'no_published_post',
      'thumbnail_damaged',
    ];
    const held = reasons.map((reason) => ({
      reason: reason as (typeof OFF)['held'][number]['reason'],
      count: 1,
      bytes: 5_000_000,
      videos: [],
    }));
    show({ ...OFF, held }, 'owner', 'sk');
    const region = within(await card('Videá, ktoré zostávajú'));
    expect(region.getAllByRole('heading', { level: 4 }).map((one) => one.textContent)).toEqual([
      'Ponechané',
      'Súbor je poškodený alebo chýba',
      'Ešte ich používa príspevok',
      'V nadčasovom príspevku alebo v sérii',
      'V žiadnom uverejnenom príspevku',
      'Poškodený náhľad',
    ]);
    expect(region.getByText(/^Niekto pri nich zvolil „Ponechať“/)).toBeDefined();
  });

  it('have no card when there are none', async () => {
    show(OFF);
    await card('Video files');
    expect(screen.queryByRole('region', { name: 'Videos that stay' })).toBeNull();
  });
});
