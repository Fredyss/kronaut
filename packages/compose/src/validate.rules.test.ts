import type {
  ImageLimits,
  MediaLimits,
  PostTypeSpec,
  ProviderManifest,
  VideoLimits,
} from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { comment, FAMILY, jpeg, main, mp4, SKY, thread } from './testing.ts';
import { type DraftItem, type DraftMedia, takesMedia, validate } from './validate.ts';

const POST = (() => {
  const [post]: readonly PostTypeSpec[] = SKY.postTypes;
  if (post === undefined) throw new Error('sky has no post type');
  return post;
})();
const IMAGE: ImageLimits = { mimes: ['image/jpeg'], maxBytes: 1_000_000 };
const VIDEO: VideoLimits = {
  mimes: ['video/mp4'],
  maxBytes: 50_000_000,
  minDurationMs: 1_000,
  maxDurationMs: 180_000,
};

function network(rules: Partial<PostTypeSpec>, media: Partial<MediaLimits> = {}): ProviderManifest {
  const spec = { ...POST, ...rules, media: { ...POST.media, ...media } };
  return { ...SKY, postTypes: [spec] };
}

const check = (manifest: ProviderManifest, ...items: DraftItem[]) =>
  validate(manifest, 'post', items);

describe('validate: an empty item', () => {
  it.each(['', ' ', '\n\t\u00a0'])('refuses a post, a reply and a comment of %j', (text) => {
    expect(check(SKY, main(text), thread(text), comment(text))).toStrictEqual([
      { code: 'item_empty', itemIndex: 0 },
      { code: 'item_empty', itemIndex: 1 },
      { code: 'item_empty', itemIndex: 2 },
    ]);
  });

  it('takes an item with media and no text', () => {
    expect(check(SKY, main('', [jpeg()]), thread('', [jpeg()]))).toStrictEqual([]);
  });

  it('names only the missing media where a post needs some', () => {
    const gallery = network({}, { minCount: 1 });
    expect(check(gallery, main(''))).toStrictEqual([
      { code: 'too_few_media', itemIndex: 0, limit: 1, actual: 0 },
    ]);
  });

  it('leaves a reply alone that the network never gets', () => {
    const { thread: _thread, comment: _comment, ...single } = POST;
    const manifest = { ...SKY, postTypes: [single] };
    expect(validate(manifest, 'post', [main(), thread(''), comment('')])).toStrictEqual([]);
  });
});

describe('validate: hashtags and mentions', () => {
  const tagged = network({ maxHashtags: 2, maxMentions: 1 });

  it('passes at the limit and fails one above', () => {
    expect(check(tagged, main('#a b#c #d @ada a@b # @'))).toStrictEqual([]);
    expect(check(tagged, main('#a\n#b #c @ada @bob'))).toStrictEqual([
      { code: 'too_many_hashtags', itemIndex: 0, limit: 2, actual: 3 },
      { code: 'too_many_mentions', itemIndex: 0, limit: 1, actual: 2 },
    ]);
  });

  it('counts replies like the post, and no comment', () => {
    const text = '#a #b #c';
    expect(check(tagged, main(), thread(text), comment(text))).toStrictEqual([
      { code: 'too_many_hashtags', itemIndex: 1, limit: 2, actual: 3 },
    ]);
    expect(check(SKY, main(text))).toStrictEqual([]);
  });
});

describe('validate: the files of one item together', () => {
  it('passes at the total size and fails one byte above', () => {
    const limited = network({}, { maxTotalBytes: 300 });
    const files = (last: number) => [jpeg({ bytes: 200 }), jpeg({ bytes: last })];
    expect(check(limited, main('x', files(100)))).toStrictEqual([]);
    expect(check(limited, main('x', files(101)))).toStrictEqual([
      { code: 'media_total_too_large', itemIndex: 0, limit: 300, actual: 301 },
    ]);
  });

  it('refuses the same file twice only where the network does', () => {
    const same = [jpeg({ id: 'a' }), jpeg({ id: 'b' }), jpeg({ id: 'a' })];
    const distinct = network({}, { distinctFiles: true });
    expect(check(distinct, main('x', same))).toStrictEqual([
      { code: 'media_repeated', itemIndex: 0 },
    ]);
    expect(check(distinct, main('x', same.slice(0, 2)))).toStrictEqual([]);
    expect(check(distinct, main('x', [jpeg(), jpeg()]))).toStrictEqual([]);
    expect(check(SKY, main('x', same))).toStrictEqual([]);
  });

  it('counts videos of their own', () => {
    const one = network({}, { maxVideos: 1, video: VIDEO });
    expect(check(one, main('x', [mp4()]))).toStrictEqual([]);
    expect(check(one, main('x', [mp4(), mp4()]))).toStrictEqual([
      { code: 'too_many_videos', itemIndex: 0, limit: 1, actual: 2 },
    ]);
  });
});

describe('validate: sizes in pixels', () => {
  it('adds up the sides of an image', () => {
    const limited = network({}, { image: { ...IMAGE, maxWidthPlusHeight: 100 } });
    const image = (height?: number) => {
      const { height: _height, ...file } = jpeg({ width: 60 });
      return main('x', [height === undefined ? file : { ...file, height }]);
    };
    expect(check(limited, image(40))).toStrictEqual([]);
    expect(check(limited, image(41))).toStrictEqual([
      { code: 'image_sides_too_long', itemIndex: 0, mediaIndex: 0, limit: 100, actual: 101 },
    ]);
    expect(check(limited, image())).toStrictEqual([
      { code: 'media_metadata_missing', itemIndex: 0, mediaIndex: 0 },
    ]);
  });

  it('needs a video of the smallest size', () => {
    const limited = network({}, { video: { ...VIDEO, minWidth: 540, minHeight: 960 } });
    const video = (width: number, height: number) => main('x', [mp4({ width, height })]);
    const low = [{ code: 'resolution_too_low', itemIndex: 0, mediaIndex: 0 }];
    expect(check(limited, video(540, 960))).toStrictEqual([]);
    expect(check(limited, video(539, 960))).toStrictEqual(low);
    expect(check(limited, video(540, 959))).toStrictEqual(low);
    const { width: _width, height: _height, ...unmeasured } = mp4();
    expect(check(limited, main('x', [unmeasured]))).toStrictEqual([
      { code: 'media_metadata_missing', itemIndex: 0, mediaIndex: 0 },
    ]);
  });
});

describe('validate: how alt text is counted', () => {
  it.each([
    ['graphemes', 1],
    ['code-points', 7],
    ['utf16', 11],
  ] as const)('counts a family as the network does, in %s', (counting, length) => {
    const altText = { supported: true, required: false, counting };
    const described = main('x', [jpeg({ altText: FAMILY })]);
    const limited = (maxLength: number) => network({}, { altText: { ...altText, maxLength } });
    expect(check(limited(length), described)).toStrictEqual([]);
    expect(check(limited(length - 1), described)).toStrictEqual([
      {
        code: 'alt_text_too_long',
        itemIndex: 0,
        mediaIndex: 0,
        limit: length - 1,
        actual: length,
      },
    ]);
  });
});

describe('takesMedia', () => {
  const takes = (type: string, media: readonly DraftMedia[]) => takesMedia(SKY, type, media);

  it('looks at the files alone, before there is a text', () => {
    expect(takes('post', [])).toBe(true);
    expect(takes('post', [jpeg()])).toBe(true);
    expect(takes('post', [mp4()])).toBe(false);
    expect(takes('remind', [jpeg()])).toBe(false);
  });

  it('takes nothing for a post type that is missing or unavailable', () => {
    expect(takes('missing', [])).toBe(false);
    expect(takes('retired', [])).toBe(false);
  });
});
