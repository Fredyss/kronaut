import { describe, expect, it } from 'vitest';
import { downloadName } from './download.ts';

const ID = 'media_01abc';

describe('the name of a downloaded file', () => {
  it.each([
    ['Leto 2026.MOV', 'video/mp4', 'Leto 2026.mp4'],
    ['Žltý kôň č. 3.png', 'image/png', 'Žltý kôň č. 3.png'],
    ['bez prípony', 'image/webp', 'bez prípony.webp'],
    ['Verzia 2.5', 'video/mp4', 'Verzia 2.5.mp4'],
    ['a/b\\c:d*e?"f<g>h|i.jpg', 'image/jpeg', 'a_b_c_d_e__f_g_h_i.jpg'],
    ['..hidden..jpg', 'image/jpeg', 'hidden.jpg'],
    ['photo\u202egpj.exe', 'image/jpeg', 'photogpj.exe.jpg'],
    ['Rozhovor s J.Novak', 'video/mp4', 'Rozhovor s J.Novak.mp4'],
    ['\ud800broken.png', 'image/png', '\ufffdbroken.png'],
  ])('turns %j into a safe name with the ending of its type', (original, mime, expected) => {
    expect(downloadName(original, mime, ID)).toBe(expected);
  });

  it.each([null, '', '.mp4', ' . ', '\u200b'])('is the id when %j leaves nothing', (original) => {
    expect(downloadName(original, 'video/mp4', ID)).toBe(`${ID}.mp4`);
  });

  it('is short enough to sign, also when the name is long', () => {
    const name = downloadName(`${'😀'.repeat(255)}`, 'video/mp4', ID);
    expect([...name]).toHaveLength(204);
  });
});
