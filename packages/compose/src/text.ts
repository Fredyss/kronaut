import type { TextRules } from '@kronaut/core';
import { countHashtags, countMentions } from '@kronaut/core/text-marks';
import { countLinks, countText } from './count.ts';
import type { DraftItem, IssueCode, ValidationIssue } from './validate.ts';

export { countLinks, countText } from './count.ts';
export { extractXUrls } from './count-x.ts';
export { toPlainText } from './plain-text.ts';
export { appendSignature } from './signature.ts';
export type { IssueCode, ValidationIssue } from './validate.ts';

export type { TextRules };

interface Counted {
  readonly code: IssueCode;
  readonly rule: Exclude<keyof TextRules, 'text'>;
  count(text: string): number;
}

const COUNTED: readonly Counted[] = [
  { code: 'too_many_links', rule: 'maxLinks', count: countLinks },
  { code: 'too_many_hashtags', rule: 'maxHashtags', count: countHashtags },
  { code: 'too_many_mentions', rule: 'maxMentions', count: countMentions },
];

export function checkText(
  rules: TextRules,
  items: readonly Pick<DraftItem, 'text'>[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  items.forEach((item, itemIndex) => {
    for (const { counting, max, urlWeight } of rules.text) {
      const actual = countText(item.text, counting, urlWeight === undefined ? {} : { urlWeight });
      if (actual > max) {
        issues.push({ code: 'text_too_long', itemIndex, counting, limit: max, actual });
      }
    }
    issues.push(...checkCounted(rules, item.text, itemIndex));
  });
  return issues;
}

function checkCounted(rules: TextRules, text: string, itemIndex: number): ValidationIssue[] {
  return COUNTED.flatMap(({ code, rule, count }) => {
    const limit = rules[rule];
    if (limit === undefined) return [];
    const actual = count(text);
    return actual > limit ? [{ code, itemIndex, limit, actual }] : [];
  });
}
