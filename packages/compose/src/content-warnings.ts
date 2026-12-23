import { findHosts, type LinkHost } from './link-hosts.ts';

export { LINK_REASONS } from './link-hosts.ts';

export interface ContentWarnings {
  readonly hiddenCharacters: number;
  readonly hiddenText: string | null;
  readonly textDirection: boolean;
  readonly links: LinkHost[];
}

const PICTOGRAPH = String.raw`\p{Extended_Pictographic}`;
const JOINING = ['Arab', 'Syrc', 'Deva', 'Beng', 'Guru', 'Gujr', 'Orya', 'Taml', 'Telu', 'Knda']
  .concat(['Mlym', 'Sinh', 'Mong', 'Khmr', 'Mymr'])
  .map((script) => String.raw`\p{scx=${script}}`)
  .join('');
const MONGOLIAN_LETTER = String.raw`(?=\p{L})\p{sc=Mong}`;

const LEGITIMATE = new RegExp(
  [
    String.raw`[0-9#*]\u{FE0F}?\u{20E3}`,
    String.raw`(?<=(?![0-9#*])\p{Emoji})[\u{FE0E}\u{FE0F}]`,
    String.raw`(?<=${PICTOGRAPH}(?:\u{FE0F}|\p{Emoji_Modifier})?)\u{200D}(?=${PICTOGRAPH})`,
    String.raw`(?<=\u{1F3F4})\u{E0067}\u{E0062}(?:\u{E0065}\u{E006E}\u{E0067}|\u{E0073}\u{E0063}\u{E0074}|\u{E0077}\u{E006C}\u{E0073})\u{E007F}`,
    String.raw`(?<=[${JOINING}])[\u{200C}\u{200D}]`,
    String.raw`(?<=${MONGOLIAN_LETTER})[\u{180B}-\u{180D}\u{180F}]`,
    String.raw`(?<=${MONGOLIAN_LETTER}[\u{180B}-\u{180D}\u{180F}]?)\u{180E}`,
  ].join('|'),
  'gu',
);
const RTL_LETTER = String.raw`[\p{sc=Arab}\p{sc=Hebr}\p{sc=Syrc}\p{sc=Thaa}\p{sc=Nkoo}]`;
const MARK = String.raw`[\u{200E}\u{200F}\u{061C}]`;
const NEAR = String.raw`[^\p{L}\u{200E}\u{200F}\u{061C}]{0,8}`;
const DIRECTION_MARK = new RegExp(
  `(?<!${MARK})${MARK}(?!${MARK})(?:(?<=${RTL_LETTER}${NEAR}${MARK})|(?=${NEAR}${RTL_LETTER}))`,
  'gu',
);
const DIRECTION_CONTROL = /[\u{202A}-\u{202E}\u{2066}-\u{2069}]/gu;
const HIDDEN =
  /(?![\n\t])[\p{Cc}\p{Default_Ignorable_Code_Point}\u{2028}\u{2029}\u{2800}\u{FFF9}-\u{FFFB}]/gu;
const KEPT_OR_HIDDEN = new RegExp(
  `(${LEGITIMATE.source}|${DIRECTION_MARK.source})|${HIDDEN.source}`,
  'gu',
);
const TAG_BASE = 0xe0000;
const CLEANING_ROUNDS = 5;

function withoutLegitimate(text: string): string {
  return text.replace(LEGITIMATE, '').replace(DIRECTION_CONTROL, '').replace(DIRECTION_MARK, '');
}

// Leaves nothing for contentWarnings to report, so whoever reads the result sees only what a person sees.
export function visibleText(text: string): string {
  let shown = text.replaceAll(/\r\n?/g, '\n').normalize('NFC').replace(DIRECTION_CONTROL, '');
  // Taking out one character can bring together two that were harmless only apart.
  for (let round = 0; round < CLEANING_ROUNDS; round += 1) {
    const before = shown;
    shown = shown.replace(KEPT_OR_HIDDEN, (part, kept?: string) =>
      kept === undefined ? '' : part,
    );
    if (shown === before) return shown.normalize('NFC');
  }
  return shown.replace(HIDDEN, '').normalize('NFC');
}

// Channels share most of a post and differ in a line such as the signature, so a line several channels hold counts once.
function hiddenIn(channels: readonly (readonly string[])[]): string[] {
  const most = new Map<string, number>();
  const kept: string[] = [];
  for (const texts of channels) {
    const here = new Map<string, number>();
    for (const line of texts.flatMap((text) => text.split('\n'))) {
      const times = (here.get(line) ?? 0) + 1;
      here.set(line, times);
      if (times <= (most.get(line) ?? 0)) continue;
      most.set(line, times);
      kept.push(line);
    }
  }
  return kept.flatMap((line) => line.match(HIDDEN) ?? []);
}

// Tag characters mirror ASCII, so an instruction written in them can be shown to the approver.
function decodeTags(text: string): string {
  const decoded = (text.match(HIDDEN) ?? [])
    .map((char) => (char.codePointAt(0) ?? 0) - TAG_BASE)
    .filter((code) => code >= 0x20 && code <= 0x7e)
    .map((code) => String.fromCodePoint(code))
    .join('');
  return decoded.trim() === '' ? '' : decoded;
}

function decodeChannel(texts: readonly string[]): string {
  return texts
    .map(decodeTags)
    .filter((decoded) => decoded !== '')
    .join(' ');
}

export function contentWarnings(channels: readonly (readonly string[])[]): ContentWarnings {
  const read = channels.map((texts) =>
    texts.map((text) => text.replaceAll(/\r\n?/g, '\n').normalize('NFC')),
  );
  const distinct = [...new Set(read.flat())];
  const stripped = new Map(distinct.map((text) => [text, withoutLegitimate(text)]));
  const odd = read.map((texts) => texts.map((text) => stripped.get(text) ?? ''));
  const instructions = [...new Set(odd.map(decodeChannel))].filter((decoded) => decoded !== '');
  return {
    hiddenCharacters: hiddenIn(odd).length,
    hiddenText: instructions.length === 0 ? null : instructions.join(' '),
    textDirection: distinct.some((text) => text.search(DIRECTION_CONTROL) !== -1),
    links: findHosts(distinct),
  };
}

export function isSuspicious(warnings: ContentWarnings): boolean {
  return (
    warnings.hiddenCharacters > 0 ||
    warnings.textDirection ||
    warnings.links.some((link) => link.reasons.length > 0)
  );
}
