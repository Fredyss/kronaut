const HASHTAG = /(?<=^|\s)#(?=\S)/gu;
const MENTION = /(?<=^|\s)@(?=\S)/gu;

export function countHashtags(text: string): number {
  return text.match(HASHTAG)?.length ?? 0;
}

export function countMentions(text: string): number {
  return text.match(MENTION)?.length ?? 0;
}
