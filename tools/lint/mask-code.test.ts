import { describe, expect, it } from 'vitest';
import { maskCode } from './mask-code.ts';

describe('maskCode', () => {
  it('blanks comments and string contents and keeps every offset and newline', () => {
    const source = 'a(\'x//y\', "q\\"r"); // c\n/* d\ne */ b(`t`);';
    const masked = maskCode(source);
    expect(masked).toHaveLength(source.length);
    expect(masked).toBe('a(\'    \', "    ");     \n    \n     b(` `);');
  });
});
