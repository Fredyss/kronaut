// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { brandStylesKey } from './styles.ts';
import { held, LOGO, mountStyle, pickLogo, refusal, STYLE, save, text } from './testing.tsx';

vi.mock('../../../base/api/retry.ts', async (original) => {
  const retry = await original<typeof import('../../../base/api/retry.ts')>();
  const sleep: typeof retry.sleep = (_ms, signal) => retry.sleep(20, signal);
  return { ...retry, sleep };
});

const LOGOS = 'POST /brands/brand_a/logos';
const SAVE = 'PUT /brands/brand_a/style';
const PAGE = '/settings/brands/brand_a';
const FILE = new File(['x'], 'logo.png', { type: 'image/png' });

afterEach(cleanup);

warmUp(async () => {
  mountStyle();
  await screen.findByRole('button', { name: 'Save style' }, COLD);
});

const leave = () => fireEvent.click(screen.getByRole('link', { name: 'All brands' }));

async function changeAndSave(colour: string) {
  fireEvent.change(await text('Main'), { target: { value: colour } });
  fireEvent.click(await save());
}

describe('the brand style page while something is under way', () => {
  it('saves only once a logo has finished uploading, and asks before leaving it', async () => {
    const upload = held();
    const { bodies } = mountStyle({ answers: { [LOGOS]: upload.answer } });
    fireEvent.change(await text('Main'), { target: { value: '#112233' } });
    expect(await save()).toHaveProperty('disabled', false);
    await pickLogo(FILE);
    await waitFor(async () => expect(await save()).toHaveProperty('disabled', true));
    fireEvent.change(await text('Main'), { target: { value: STYLE.colours.main } });
    leave();
    const dialog = await screen.findByRole('dialog', { name: 'Leave without saving?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Keep editing' }));
    upload.give(Response.json({ ...LOGO, id: 'brand_logo_b' }, { status: 201 }));
    await waitFor(async () => expect(await save()).toHaveProperty('disabled', false));
    fireEvent.click(await save());
    await waitFor(() => expect(bodies(SAVE)).toHaveLength(1));
    expect(bodies(SAVE)[0]).toMatchObject({ logos: { onLight: 'brand_logo_b' } });
  });

  it('leaves once a running save is stored, without asking', async () => {
    const saving = held();
    const { router } = mountStyle({ answers: { [SAVE]: saving.answer } });
    await changeAndSave('#112233');
    leave();
    await waitFor(async () => expect(await save()).toHaveProperty('disabled', true));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(router.state.location.pathname).toBe(PAGE);
    saving.give(Response.json({ ...STYLE, version: 4 }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/settings/brands'));
  });

  it('asks before leaving when the running save fails', async () => {
    const saving = held();
    const { router } = mountStyle({ answers: { [SAVE]: saving.answer } });
    await changeAndSave('#112233');
    leave();
    saving.give(refusal(409, 'version_conflict'));
    expect(await screen.findByRole('dialog', { name: 'Leave without saving?' })).toBeDefined();
    expect(router.state.location.pathname).toBe(PAGE);
  });

  it('saves although the session got a new cookie on the way', async () => {
    let refused = 0;
    const { router, bodies } = mountStyle({
      answers: {
        [SAVE]: () =>
          refused++ === 0
            ? refusal(401, 'unauthenticated')
            : Response.json({ ...STYLE, version: 4 }),
      },
    });
    await changeAndSave('#112233');
    await waitFor(() => expect(bodies(SAVE)).toHaveLength(2));
    expect(bodies(SAVE)[1]).toEqual(bodies(SAVE)[0]);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(router.state.location.pathname).toBe('/settings/brands/brand_a');
  });

  it('goes to the sign-in page when the session has ended', async () => {
    const { router } = mountStyle({ answers: { [SAVE]: () => refusal(401, 'unauthenticated') } });
    await changeAndSave('#112233');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('starts from the style of this visit, not from a cached one', async () => {
    const { queryClient, change, router, bodies } = mountStyle();
    await save();
    await router.navigate({ to: '/settings/brands' });
    change({ ...STYLE, version: 8, headingFont: 'geist' });
    expect(queryClient.getQueryData(brandStylesKey('ws_1'))).toMatchObject({
      items: [{ version: 3 }],
    });
    await router.navigate({ to: '/settings/brands/$brandId', params: { brandId: 'brand_a' } });
    await changeAndSave('#112233');
    await waitFor(() => expect(bodies(SAVE)).toHaveLength(1));
    expect(bodies(SAVE)[0]).toMatchObject({ expectedVersion: 8, headingFont: 'geist' });
  });

  it('sends a logo again by itself while the server is busy', async () => {
    let busy = 2;
    const { bodies } = mountStyle({
      answers: {
        [LOGOS]: () =>
          busy-- > 0
            ? refusal(503, 'unavailable')
            : Response.json({ ...LOGO, id: 'brand_logo_b' }, { status: 201 }),
      },
    });
    await save();
    await pickLogo(FILE);
    await waitFor(async () => expect(await save()).toHaveProperty('disabled', false));
    expect(bodies(LOGOS)).toHaveLength(3);
  });

  it('stops sending a logo again once the page is left', async () => {
    const upload = held();
    const { bodies } = mountStyle({ answers: { [LOGOS]: upload.answer } });
    await save();
    await pickLogo(FILE);
    await waitFor(() => expect(bodies(LOGOS)).toHaveLength(1));
    leave();
    const dialog = await screen.findByRole('dialog', { name: 'Leave without saving?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Leave' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Save style' })).toBeNull());
    upload.give(refusal(503, 'unavailable'));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(bodies(LOGOS)).toHaveLength(1);
  });

  it('goes on from its own save when only the answer was lost', async () => {
    const lost = { ...STYLE, version: 4, colours: { ...STYLE.colours, main: '#112233' } };
    const { bodies, change } = mountStyle({
      answers: {
        [SAVE]: () => {
          change(lost);
          return refusal(503, 'unavailable');
        },
      },
    });
    await changeAndSave('#112233');
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeDefined();
    await waitFor(async () => expect(await save()).toHaveProperty('disabled', false));
    await changeAndSave('#445566');
    await waitFor(() => expect(bodies(SAVE)).toHaveLength(2));
    expect(bodies(SAVE)[1]).toMatchObject({ expectedVersion: 4, colours: { main: '#445566' } });
  });

  it('sends an unconfirmed save again only once a logo has finished uploading', async () => {
    const upload = held();
    mountStyle({
      answers: { [LOGOS]: upload.answer, [SAVE]: () => refusal(503, 'unavailable') },
    });
    await changeAndSave('#112233');
    const again = await screen.findByRole('button', { name: 'Try again' });
    await waitFor(() => expect(again).toHaveProperty('disabled', false));
    await pickLogo(FILE);
    await waitFor(() => expect(again).toHaveProperty('disabled', true));
  });

  it('keeps asking when the upload is refused while the person decides', async () => {
    const upload = held();
    const { router } = mountStyle({ answers: { [LOGOS]: upload.answer } });
    await save();
    await pickLogo(FILE);
    await screen.findByRole('button', { name: 'Uploading…' });
    leave();
    await screen.findByRole('dialog', { name: 'Leave without saving?' });
    upload.give(refusal(413, 'payload_too_large'));
    expect(await screen.findByText('The logo is larger than 2 MB.')).toBeDefined();
    expect(router.state.location.pathname).toBe(PAGE);
  });

  it('drops the conflict once the other version turns out to be its own save', async () => {
    const own = { ...STYLE, version: 4, colours: { ...STYLE.colours, main: '#112233' } };
    let saves = 0;
    const { bodies, change } = mountStyle({
      answers: {
        [SAVE]: () => {
          saves += 1;
          if (saves === 1) return refusal(503, 'unavailable');
          change(own);
          return refusal(409, 'version_conflict');
        },
      },
    });
    await changeAndSave('#112233');
    await screen.findByRole('button', { name: 'Try again' });
    await waitFor(async () => expect(await save()).toHaveProperty('disabled', false));
    await changeAndSave('#445566');
    await waitFor(() => expect(bodies(SAVE)).toHaveLength(2));
    await waitFor(async () => expect(await save()).toHaveProperty('disabled', false));
    expect(screen.queryByRole('button', { name: 'Load the saved style' })).toBeNull();
    fireEvent.click(await save());
    await waitFor(() => expect(bodies(SAVE)).toHaveLength(3));
    expect(bodies(SAVE)[2]).toMatchObject({ expectedVersion: 4, colours: { main: '#445566' } });
  });
});
