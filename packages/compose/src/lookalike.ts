const TWIN_LETTERS = ['Latn', 'Cyrl', 'Grek', 'Armn', 'Cher', 'Copt', 'Lisu'].map(
  (script) => new RegExp(String.raw`\p{sc=${script}}`, 'u'),
);
const RARE_LETTER = /[\p{sc=Cher}\p{sc=Copt}\p{sc=Lisu}]/u;
const PHONETIC = /[\u{0250}-\u{02AF}\u{1D00}-\u{1DBF}\u{A720}-\u{A7FF}\u{AB30}-\u{AB6F}]/u;
const NOT_IN_LABEL = /[^\p{L}\p{M}\p{N}_-]/u;
const LATIN_TWINS = /^[аеорсухіјѕԁһӏԛԝгпкмтвнοανρτικυεօոսհյցքզѵլ\d-]+$/u;
const WRITTEN_TWINS =
  /^[аеорсухіјѕԁһӏԛԝгпкмтвнοανρτικυεօոսհյցքզѵլАВСЕНІЈКМОРЅТУХԚԜҺӀΑΒΕΖΗΙΚΜΝΟΡΤΥΧՕՍѴԼ\d-]+$/u;
const DOTLESS_I_TLDS = new Set(['tr', 'az', 'ist', 'istanbul']);

// The .gr registry keeps every name that looks the same in capitals for one holder, in Greek or Latin letters. A small ν or υ looks like another Latin letter than its capital does.
// https://grweb.ics.forth.gr/public/domains/idn?lang=en (2026-12-24)
const GREEK_NAME = /^(?:(?![νυ])[\p{sc=Grek}\d-])+$/u;

export function isLookalike(written: string, tld: string, registered: boolean): boolean {
  const label = written.toLowerCase();
  if (NOT_IN_LABEL.test(label) || PHONETIC.test(label)) return true;
  if (label.normalize('NFKC') !== label) return true;
  if (label.includes('ı') && !DOTLESS_I_TLDS.has(tld)) return true;
  if (TWIN_LETTERS.filter((letter) => letter.test(label)).length > 1) return true;
  if (!/^[a-z0-9-]+$/.test(tld) || /^[\d-]+$/.test(label)) return false;
  if (registered && tld === 'gr' && GREEK_NAME.test(written)) return false;
  return RARE_LETTER.test(label) || LATIN_TWINS.test(label) || WRITTEN_TWINS.test(written);
}
