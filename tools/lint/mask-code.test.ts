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

  it('blanks a regex literal with a quote, a class and an escape', () => {
    masks("x = /'[/]*\\//g;", 'x = /       /g;');
  });

  it('blanks a regex after a keyword', () => {
    masks("if (a) b; else /'/.test(c);", 'if (a) b; else / /.test(c);');
  });

  it('leaves a division alone, also after a non-null assertion', () => {
    masks("y = a / b / c; z = d! / 2; w = '`';", "y = a / b / c; z = d! / 2; w = ' ';");
  });

  it('keeps the code inside a template expression', () => {
    const open = '$' + '{';
    masks(`\`a${open}f('\`')}b\`;`, `\` ${open}f(' ')} \`;`);
  });

  it('ends a broken string at its line', () => {
    masks("'abc\nf();", "'   \nf();");
  });
});
