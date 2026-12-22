// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyTheme, chooseTheme, storedTheme, ThemeToggle } from './theme.tsx';

const original = Object.getOwnPropertyDescriptor(window, 'matchMedia');

interface FakeMedia {
  matches: boolean;
  fire(matches: boolean): void;
}

function fakeMedia(matches: boolean): FakeMedia {
  const listeners = new Set<(event: { matches: boolean }) => void>();
  const media: FakeMedia = {
    matches,
    fire(next) {
      media.matches = next;
      for (const listener of listeners) listener({ matches: next });
    },
  };
  const query = (text: string) => ({
    media: text,
    get matches() {
      return text === '(prefers-color-scheme: dark)' && media.matches;
    },
    addEventListener: (_type: string, listener: (event: { matches: boolean }) => void) => {
      listeners.add(listener);
    },
    removeEventListener: (_type: string, listener: (event: { matches: boolean }) => void) => {
      listeners.delete(listener);
    },
  });
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: query });
  return media;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  chooseTheme('system');
  localStorage.clear();
  document.documentElement.className = '';
  if (original) Object.defineProperty(window, 'matchMedia', original);
  else Reflect.deleteProperty(window, 'matchMedia');
});

// happy-dom's localStorage keeps the first method it sees, so spies need a fresh Storage.
function freshStorage(): void {
  vi.stubGlobal('localStorage', new Storage());
}

function classes(): string[] {
  return [...document.documentElement.classList];
}

describe('theme toggle', () => {
  it('flips between light and dark from a light OS, remembering the choice', () => {
    fakeMedia(false);
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole('button', { name: 'Theme: light' }));
    expect(classes()).toEqual(['dark']);
    expect(localStorage.getItem('kronaut.theme')).toBe('dark');
    expect(storedTheme()).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Theme: dark' }));
    expect(classes()).toEqual(['light']);
    expect(localStorage.getItem('kronaut.theme')).toBe('light');
    expect(screen.getByRole('button', { name: 'Theme: light' })).toBeDefined();
  });

  it('starts at dark on a dark OS and one click gives light', () => {
    fakeMedia(true);
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole('button', { name: 'Theme: dark' }));
    expect(classes()).toEqual(['light']);
    expect(localStorage.getItem('kronaut.theme')).toBe('light');
    expect(screen.getByRole('button', { name: 'Theme: light' })).toBeDefined();
  });

  it('never removes the stored choice or stores system on a click', () => {
    fakeMedia(true);
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem');
    freshStorage();
    render(<ThemeToggle />);
    for (let click = 0; click < 4; click += 1) {
      fireEvent.click(screen.getByRole('button'));
      expect(localStorage.getItem('kronaut.theme')).not.toBeNull();
    }
    expect(removeItem).not.toHaveBeenCalled();
    expect(setItem.mock.calls.map(([, value]) => value)).not.toContain('system');
  });

  it('follows a live OS change only while the choice is system', () => {
    const media = fakeMedia(false);
    render(<ThemeToggle />);
    expect(screen.getByRole('button', { name: 'Theme: light' })).toBeDefined();
    act(() => media.fire(true));
    expect(screen.getByRole('button', { name: 'Theme: dark' })).toBeDefined();
    act(() => {
      media.fire(false);
      chooseTheme('light');
    });
    act(() => media.fire(true));
    expect(screen.getByRole('button', { name: 'Theme: light' })).toBeDefined();
  });

  it('treats a missing matchMedia as light', () => {
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: undefined });
    render(<ThemeToggle />);
    expect(screen.getByRole('button', { name: 'Theme: light' })).toBeDefined();
  });

  it('keeps working when storage throws', () => {
    fakeMedia(false);
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked);
    freshStorage();
    expect(() => localStorage.getItem('kronaut.theme')).toThrow('blocked');
    applyTheme(storedTheme());
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole('button', { name: 'Theme: light' }));
    expect(classes()).toEqual(['dark']);
    fireEvent.click(screen.getByRole('button', { name: 'Theme: dark' }));
    expect(classes()).toEqual(['light']);
    expect(screen.getByRole('button', { name: 'Theme: light' })).toBeDefined();
  });
});
