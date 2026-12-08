import { describe, expect, it } from 'vitest';
import { maskCode } from './mask-code.ts';

function masks(source: string, expected: string) {
  const masked = maskCode(source);
  expect(masked).toHaveLength(source.length);
  expect(masked).toBe(expected);
}

describe('maskCode', () => {
  it('blanks comments and string contents and keeps every offset and newline', () => {
    masks(
      'a(\'x//y\', "q\\"r"); // c\n/* d\ne */ b(`t`);',
      'a(\'    \', "    ");     \n    \n     b(` `);',
    );
  });

  it('blanks regex literals, but not a division', () => {
    masks("x = /'[/]*/g; y = a / b / c;", 'x = /     /g; y = a / b / c;');
  });

  it('keeps the code inside a template expression', () => {
    masks("`a${f('`')}b`;", "` ${f(' ')} `;");
  });

  it('ends a broken string at its line', () => {
    masks("'abc\nf();", "'   \nf();");
  });
});
