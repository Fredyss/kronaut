import { describe, expect, it } from 'vitest';
import { composeSearch } from '../../composer/compose/search.ts';
import { slotCompose, slotKey } from './entry/entries.ts';
import { calendarSearch } from './search.ts';

describe('tag filter', () => {
  it('keeps a public tag id and drops anything else', () => {
    const tag = 'tag_01jbcdefghjkmnpqrstvwxyz01';
    expect(calendarSearch({ tag })).toEqual({ tag });
    expect(calendarSearch({ tag: 'post_01jbcdefghjkmnpqrstvwxyz01' })).toEqual({});
    expect(calendarSearch({ tag: 'launch' })).toEqual({});
  });
});

describe('brand filter', () => {
  it('keeps a public brand id or none and drops anything else', () => {
    const brand = 'brand_01jbcdefghjkmnpqrstvwxyz01';
    expect(calendarSearch({ brand })).toEqual({ brand });
    expect(calendarSearch({ brand: 'none' })).toEqual({ brand: 'none' });
    expect(calendarSearch({ brand: 'tag_01jbcdefghjkmnpqrstvwxyz01' })).toEqual({});
    expect(calendarSearch({ brand: 'acme' })).toEqual({});
    expect(calendarSearch({ brand: ['none'] })).toEqual({});
  });
});

describe('group filter', () => {
  it('keeps a public group id and drops anything else, beside a brand', () => {
    const group = 'grp_01jbcdefghjkmnpqrstvwxyz01';
    const brand = 'brand_01jbcdefghjkmnpqrstvwxyz01';
    expect(calendarSearch({ group, brand })).toEqual({ group, brand });
    expect(calendarSearch({ group: 'none' })).toEqual({});
    expect(calendarSearch({ group: 'brand_01jbcdefghjkmnpqrstvwxyz01' })).toEqual({});
    expect(calendarSearch({ group: [group] })).toEqual({});
  });
});

describe('slot to composer', () => {
  it('opens the composer at the slot in the shown time zone', () => {
    const search = slotCompose(slotKey('2026-10-01', 9), 'Europe/Bratislava');
    expect(calendarSearch({ view: 'day', ...search })).toEqual({
      view: 'day',
      compose: 'new',
      at: '2026-10-01T09:00',
      tz: 'Europe/Bratislava',
    });
  });

  it('keeps a public post id for the edit dialog and the compose route, with the time a copy is for', () => {
    const post = 'post_01jbcdefghjkmnpqrstvwxyz01';
    expect(calendarSearch({ compose: post, view: 'nope' })).toEqual({ compose: post });
    const slot = { at: '2026-10-01T09:00', tz: 'Europe/Bratislava' };
    expect(calendarSearch({ compose: post, ...slot })).toEqual({ compose: post, ...slot });
    expect(calendarSearch({ compose: 'post_1' })).toEqual({});
    expect(calendarSearch({ compose: 'new', post })).toEqual({ compose: 'new' });
    expect(composeSearch({ post })).toEqual({ post });
    expect(composeSearch({ post: 'media_01jbcdefghjkmnpqrstvwxyz01' })).toEqual({});
  });

  it('drops a time and zone without the dialog, and anything malformed', () => {
    expect(calendarSearch({ at: '2026-10-01T09:00', tz: 'UTC' })).toEqual({});
    expect(calendarSearch({ compose: 'new', at: '2026-10-01 09:00', tz: 'Mars/Olympus' })).toEqual({
      compose: 'new',
    });
    expect(composeSearch({ at: '2026-10-01T09:00', tz: 'America/New_York' })).toEqual({
      at: '2026-10-01T09:00',
      tz: 'America/New_York',
    });
  });
});
