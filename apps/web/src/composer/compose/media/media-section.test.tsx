// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { jpeg, mount, pickFiles, warmComposer } from '../testing.tsx';

vi.mock('../content/editor.tsx', async () => ({
  default: (await import('../testing.tsx')).MockEditor,
}));

vi.mock('./media.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./media.ts')>()),
  thumbnail: async () => 'data:image/jpeg;base64,AA==',
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const tile = (position: number) =>
  screen.getByRole('button', { name: new RegExp(`^Details of image ${position}`) });
const expanded = (position: number) => tile(position).getAttribute('aria-expanded');

async function start(...names: string[]) {
  mount();
  await screen.findByLabelText('Text');
  pickFiles(names.map((name) => jpeg(name)));
  await screen.findByRole('button', { name: /^Details of image 1/ });
}

warmComposer();

describe('image tiles', () => {
  it('opens the details of the last image, then of the tile that is pressed', async () => {
    await start('a.jpg', 'b.jpg');
    expect([expanded(1), expanded(2)]).toEqual(['false', 'true']);
    expect(screen.getByLabelText('Alt text for image 2')).toBeDefined();
    fireEvent.click(tile(1));
    expect([expanded(1), expanded(2)]).toEqual(['true', 'false']);
    expect(screen.getByLabelText('Alt text for image 1')).toBeDefined();
    expect(screen.queryByLabelText('Alt text for image 2')).toBeNull();
    fireEvent.click(tile(1));
    expect(expanded(1)).toBe('false');
    expect(screen.queryByLabelText('Alt text for image 1')).toBeNull();
  });

  it('says on the tile whether the image still has no alt text', async () => {
    await start('a.jpg');
    expect(tile(1).textContent).toContain('no alt text');
    fireEvent.change(screen.getByLabelText('Alt text for image 1'), {
      target: { value: 'A cat' },
    });
    expect(tile(1).textContent).not.toContain('no alt text');
  });

  it('says on a closed tile that the image is AI-generated', async () => {
    await start('a.jpg');
    expect(tile(1).textContent).not.toContain('AI');
    fireEvent.click(screen.getByLabelText('Image 1 is AI-generated'));
    fireEvent.click(tile(1));
    expect(expanded(1)).toBe('false');
    expect(tile(1).textContent).toContain('AI-generated');
  });

  it('opens a newly added image after the details were closed or another one was open', async () => {
    await start('a.jpg');
    fireEvent.click(tile(1));
    expect(expanded(1)).toBe('false');
    pickFiles([jpeg('b.jpg')]);
    await screen.findByLabelText('Alt text for image 2');
    expect([expanded(1), expanded(2)]).toEqual(['false', 'true']);
    fireEvent.click(tile(1));
    pickFiles([jpeg('c.jpg')]);
    await screen.findByLabelText('Alt text for image 3');
    expect([expanded(1), expanded(3)]).toEqual(['false', 'true']);
  });

  it('keeps the moved image open and offers no move for a single image', async () => {
    await start('a.jpg', 'b.jpg');
    fireEvent.change(screen.getByLabelText('Alt text for image 2'), { target: { value: 'B' } });
    fireEvent.click(screen.getByRole('button', { name: 'Move image 2 earlier' }));
    expect(expanded(1)).toBe('true');
    const alt = screen.getByLabelText('Alt text for image 1') as HTMLInputElement;
    expect(alt.value).toBe('B');
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(screen.queryByRole('button', { name: /^Move image/ })).toBeNull();
  });

  it('moves focus to the file picker when an image is removed', async () => {
    await start('a.jpg');
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(document.activeElement?.getAttribute('type')).toBe('file'));
    expect(screen.queryByRole('button', { name: /^Details of image/ })).toBeNull();
  });
});
