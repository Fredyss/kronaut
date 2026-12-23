import { escapeHtml } from '../html/escape.ts';

const SENTENCE_END = /(?<=[a-z0-9)`"]\.) (?=[A-Z`])/;
const LEAD = 2;

export function prose(description: string): string {
  const sentences = escapeHtml(description).split(SENTENCE_END);
  if (sentences.length <= LEAD + 1) return sentences.join(' ');
  const [lead, rest] = [sentences.slice(0, LEAD), sentences.slice(LEAD)];
  return [lead.join(' '), '', ...rest.map((sentence) => `- ${sentence}`)].join('\n');
}
