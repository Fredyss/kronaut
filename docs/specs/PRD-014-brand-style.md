# PRD-014: Brand style and brand images

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-23

## Goal

This builds [ADR-0105](../adr/0105-brand-style-and-ready-layouts.md) and with it outcome 4 of the [Goal](../GOAL.md): the brand is defined once, not prompted each time.

An owner or admin stores a brand's logo, colours, fonts and tone once. After that a person or an agent picks a layout, writes the texts, and gets an image with the right logo, colours and fonts in the right place. Code draws it, so the logo and the letters are always right.

## Scope

**In:**

- One style per brand: logo, colours, fonts, tone, and which layouts the brand uses.
- Seven layouts in four formats, drawn by Kronaut.
- Making an image, trying one without keeping it, and reading how one was made, so it can be made again with a change.
- The MCP tool `make_brand_image`, and the style in `get_brand_context`.
- The agent mark for posts that use an image with an agent's words.
- Two web screens: the brand's style in Settings → Brands, and "Make a brand image" in the media library.

**Out (non-goals):**

- Own layouts, own fonts, SVG logos (ADR-0105).
- Layouts for video.
- Checking a post against the tone. The person who approves judges it.
- The built-in assistant's use of the tone and layouts. It comes with the assistant.
- Images for someone restricted to some brands or channels.
- The 10-minute rule for changing a style. ADR-0098 brings it to these routes together with the others.

## Terms

The [Glossary](../../GLOSSARY.md) gains **Brand style**, **Layout** and **Brand image**, and its entries for Brand and Agent-written content name them.

A layout is never called a template: that is a kind of saved text. The places in a layout that hold words are its **texts**, never slots: a slot is a time in a queue.

## Behaviour

### The style

| Part | What it holds | Limits |
| --- | --- | --- |
| Logo | one for light and one for dark backgrounds, at least one of them | PNG or WebP, 2 MiB, 25 megapixels |
| Colours | main, accent, light, dark | `#rrggbb` |
| Fonts | one for headings, one for text | from the shipped set: 9 and 5 |
| Tone | description, words to use, words to avoid, sample texts | 1,000 characters; 40 words of 40 characters each; 5 samples of 800 |
| Layouts | the ones the brand uses | at least one |

1. Uploading a logo and saving the style are two steps. A logo that no style uses is removed by the hourly media clean-up, once it is a day old and the style hasn't changed for a day, so a replaced logo can come back. Past 20 unused ones a brand takes no more.
2. A logo is decoded and drawn anew, so nothing of the uploaded file is kept but its pixels. Its transparent border is cut off. A fully transparent one is refused, and so is one under 8 pixels on a side or more than 20 times as long as wide.
3. Saving replaces the whole style and needs the version it was read at. An older one is refused, so two people can't overwrite each other.
4. The answer lists on which of the four colours text can be read (WCAG AA). An image can only use one of those.
5. An archived brand can't be changed and makes no images.

The tone limits are small because `get_brand_context` returns the tone of every active brand in one answer of at most 512 KiB. Styles that are too large together are left out and named in `omitted`, so the agent keeps the channels.

### The layouts

| Layout | Texts (characters, * required) | Photo |
| --- | --- | --- |
| `headline` | headline* 120, text 180 | optional |
| `photo` | headline* 90, label 40 | required |
| `quote` | quote* 220, name* 50, role 60 | optional |
| `event` | date* 14, title* 70, place* 60, time 40 | optional |
| `number` | number* 10, text* 120, source 70 | none |
| `list` | title* 60, point1* and point2* 70, point3 to point5 70 | none |
| `product` | name* 60, price 16, text 110 | required |

Formats: `square` 1080 × 1080, `portrait` 1080 × 1350, `story` 1080 × 1920, `landscape` 1600 × 900. In a story, nothing stands where the network draws its own buttons.

- The number of characters is the most a text may have. A long word can fit less; the refusal then says how much did fit.
- Characters that draw nothing, such as a zero-width space, are dropped before anything is counted.
- Text shrinks between a largest and a smallest size and never below it.
- Text over a photo stays readable: Kronaut measures the photo behind each text and lays just enough of the brand's colour over it. The colour under one text never reaches the other.
- Each heading font has its own spacing, and some are set in capitals. So the same layout looks different for each brand.
- The background is one of the brand's colours. Left out, it is the first readable one of main, accent, light and dark.

### Making an image

1. The caller names the brand, a layout that the brand uses, a format, the texts, and a photo where the layout takes one. Nothing else can be set.
2. Kronaut reads the style and the photo, draws, and stores a JPEG in the media library. The brand isn't locked meanwhile.
3. The image keeps a note: brand, style version, layout and its version, format, background, texts, photo.
4. The image's alt text is its texts, which a person can change as for any image.
5. The image takes over the photo's AI label, also when the photo gets it later. A label that is locked on the photo is locked on the image.

`basedOn` names the image a new one was made from. The new one then keeps who wrote the first one's words.

### Whose words they are

An image has an **agent's words** when a key or agent made it, when it is based on an image that has them, or when its photo is itself an image that has them. The database sets this from the actor and keeps which agent wrote them; nothing can clear or change it.

The library keeps one image for the same picture. When a key makes one that a person made before, the image gets the mark from then on. A post that already uses it stays as it is: a person wrote those words when it was written.

A post that uses such an image, in its shared content or for one channel, is agent-written from then on (ADR-0100), whoever added the image. It needs a person's approval or a standing approval even where the policy asks for none. A standing approval covers only the words of the agent it was given to: an image with the words of another agent, or of several, counts as another agent's edit of the post (ADR-0084).

**Known limit:** a person who types an agent's words again by hand, without `basedOn`, makes an image with a person's words. Text typed into a post has the same limit today.

### Refusals

| Case | Answer |
| --- | --- |
| Text too long, with how much fits | 422 `text_too_long`, `limit` |
| Character the font lacks, with that character | 422 `character_missing`, `character` |
| Required text missing, or a text the layout doesn't have | 422 `text_missing`, `text_unknown` |
| No readable text on that background | 422 `contrast_too_low` |
| Photo missing, unknown, unreadable, or not used by the layout | 422 `photo_required`, `photo_unknown`, `photo_unreadable`, `photo_not_used` |
| The brand has no style, or doesn't use the layout | 422 `style_missing`, `layout_not_used` |
| `basedOn` isn't a brand image | 422 `image_unknown` |
| No logo, or not this brand's | 422 `logo_missing`, `logo_unknown` |
| Logo in another format, broken, too large or empty | 415 `logo_unsupported`; 422 `logo_undecodable`, `logo_too_many_pixels`, `logo_empty`, `logo_too_narrow`; 413 |
| Twenty unused logos already | 409 `too_many_logos` |
| Style changed meanwhile | 409 `version_conflict` |
| Brand archived | 409 `brand_archived` |
| Too many images at once, or one that takes too long: its photo 15 seconds, all of it 20 | 503 `unavailable` |

## API

| Route | Who | Action |
| --- | --- | --- |
| `GET /brand-styles` | session, key; a restricted one sees its own brands | `brands:read` |
| `PUT /brands/:brandId/style` | session, owner or admin | `brands:write` |
| `POST /brands/:brandId/logos` | session, owner or admin | `brands:write` |
| `POST /brand-images` | session, key; whole workspace | `media:write` |
| `POST /brand-images/preview` | session; whole workspace | `media:write` |
| `GET /brand-images/:mediaId` | session, key; whole workspace | `media:read` |

All paths start with `/v1/workspaces/:workspaceId`. The preview also takes a style that isn't saved yet, and draws a placeholder where a needed photo is missing.

**MCP:** `make_brand_image` runs `brand_images.make` and requires an idempotency key. `get_brand_context` adds each brand's `style` and one `imageOptions` with the layouts, their texts and the formats. The tone is wrapped as untrusted text with the source `brand`. `list_media` already finds the photos.

## Retries

| Event | Outcome |
| --- | --- |
| Same key, same body | the first answer, no second image |
| Same key, other body | 409 |
| New key, same content and style | the drawing is the same, so the library keeps one image; its note stays the first one's, except that it can gain the agent's words |
| The answer is lost after the image was stored | the retry gets the stored answer |
| The server stops while drawing | nothing is stored; the retry draws again |
| Logo uploaded, then the style isn't saved | the logo is removed a day later |

## Data

Two migrations, both only adding:

- `brand_logos`, `brand_styles` and `brand_images`, each with row-level security. The app can't delete a row of `brand_images`, and can change only the agent's words and who wrote them, never back, and a photo that was lost.
- A trigger that sets the agent's words and their agent on `brand_images`, one that passes on an AI label, and one on `item_media` and `destination_media` that marks the post.

A brand with images can't be deleted from the database, because that would take the agent mark off images that stay. The app has no such delete.

## Security

- **Logos and photos** are decoded in a worker thread by the same code as every upload, with the same limits, and never served as they came.
- **Texts** become outlines by the font's own shapes. The drawing holds only paths, rectangles, gradients and pictures that Kronaut made itself, so no text can be read as markup or load anything.
- **Drawing** runs one at a time in a worker of its own, apart from uploads, and stops after 20 seconds. A photo that is far longer than its place is first cut around its middle, so a long, thin one can't become a huge strip. The server makes at most 2 images at once and takes 1 logo; more is refused at once, never queued. Previews: 4 for a workspace, 12 for the server.
- **Colours, fonts and layouts** come from fixed lists or a strict pattern.
- **The tone** reaches an agent only as marked, untrusted text.
- **The fonts** ship with Kronaut and are checked against recorded hashes. Nobody can upload one.

## Tests

The list under "Enforced by" in ADR-0105, plus: contrast behind text on photos; a photo that is itself a brand image; a label set on the photo afterwards; the removal of unused logos; two saves at once; many images at once while others read; a transparent photo; the preview storing nothing; the recorded hashes and licence of every font.

## Slices

1. This spec, the drawing, the database, the API and the MCP tool.
2. The two screens, in English, Slovak and Czech.

## Decisions

All are two-way doors that ADR-0105 leaves open:

- **opentype.js** (MIT) turns text into outlines and sharp, already in use, draws them. It needs no browser and reads no markup.
- **The layouts lead with the photo and large type.** The first drafts looked like plain examples, and the maintainer turned them down on 2026-12-23.
- **Seven layouts, not more,** each clearly different.
- **The background is a choice among the brand's colours,** so a feed isn't one colour throughout.
- **The layouts are data for callers.** The media package takes one request and returns one image; how a layout is drawn stays inside it.

The terms and the module design were checked on 2026-12-23 against the glossary and with real cases. That renamed two terms, moved the text rules into the media package, and found three gaps that this spec closes: the photo that is itself an image with an agent's words, the label that comes later, and the deleted brand. Nothing in ADR-0105 had to change.
