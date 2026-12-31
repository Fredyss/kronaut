// Every character that normalizing can join to the one before it: the marks, the Korean vowel and
// final jamo and two Kirat Rai vowel signs. Half a surrogate pair counts too, because joined texts can complete it to a mark.
// Normalizing takes quadratic time in the length of such a run, and no language writes a long one.
export const COMBINING_RUNS = /[\p{M}\p{Cs}\u1161-\u1175\u11A8-\u11C2\u{16D67}\u{16D68}]+/gu;

const MARK = new RegExp(COMBINING_RUNS.source, 'u');
// Characters that aren't drawn don't end a pile of marks. They stay, because emoji and several scripts need them.
const PILES =
  /[\p{M}\p{Cs}\u1161-\u1175\u11A8-\u11C2\u{16D67}\u{16D68}\p{Cf}\p{Default_Ignorable_Code_Point}]+/gu;

export function shortenRuns(text: string, max: number): string {
  return text.replace(PILES, (pile) => {
    let marks = 0;
    return [...pile].filter((char) => !MARK.test(char) || ++marks <= max).join('');
  });
}
