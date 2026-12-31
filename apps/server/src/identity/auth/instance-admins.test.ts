import { describe, expect, it } from 'vitest';
import { parseInstanceAdmins } from '../../base/config/config.ts';
import { isInstanceAdmin } from './instance-admins.ts';

describe('isInstanceAdmin', () => {
  it.each([
    ['Jan@žilina.sk', 'jan@xn--ilina-tib.sk'],
    ['jan@xn--ilina-tib.sk', 'jan@Žilina.sk'],
    ['J\u030Cadmin@example.test', 'J\u030Cadmin@example.test'],
    ['J\u030Cadmin@example.test', '\u01F0admin@example.test'],
  ])('knows the admin listed as %s by the address %s', (listed, email) => {
    expect(isInstanceAdmin(parseInstanceAdmins(listed), email)).toBe(true);
  });

  it('takes no address that only looks like a listed one', () => {
    const admins = parseInstanceAdmins('admin@gmail.com');
    expect(isInstanceAdmin(admins, 'admin@ｇmail.com')).toBe(false);
    expect(isInstanceAdmin(admins, 'ádmin@gmail.com')).toBe(false);
  });
});
