# ADR-0105: A brand stores its style, and ready layouts turn it into images

- **Status:** Proposed
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Amends:**
  - [ADR-0030](0030-frozen-mcp-tool-set.md) and [ADR-0086](0086-mcp-planning-tools.md): one more MCP tool, `make_brand_image`.
  - [ADR-0100](0100-agent-content-stays-agent-content.md): a post also counts as agent-written when it uses an image whose texts an agent or the assistant wrote.
- **Enforced by:** nothing yet. Planned: image tests for every layout and format with short, long and accented text; tests that a text that doesn't fit and a character the font lacks are refused; db tests that a changed style leaves an existing image as it is, that a restricted member or key can't make an image or read another brand's style, that a key can't change a style, that a logo in use can't be deleted, and that a post with an agent's image text needs an approval under policy `none`; and one that no model draws or places the logo or text.

## Decision

A brand stores its style once. Kronaut ships ready layouts and fills them with that style, so every image made for the brand has the right logo, colours and fonts in the right place. Kronaut chooses the layouts it ships; a brand picks among them and can't build its own yet.

**What a brand's style holds**

- **Logo:** one version for light and one for dark backgrounds, PNG or WebP. At least one is needed. A logo belongs to the style: it isn't in the media library, and nobody can delete it there.
- **Colours:** a main colour, an accent, a light and a dark one.
- **Fonts:** one for headings and one for text, from a set that Kronaut ships. Every font in it has an open licence and all letters of English, Slovak and Czech.
- **Tone:** a short description, words to use and to avoid, and a few sample texts.
- **Layouts:** which of the ready ones the brand uses.

There is one style per brand. Channels without a brand have none. Owners and admins change it, in a session with recent authentication (`brands:write`, [ADR-0098](0098-second-factor-sign-in.md)). Members, keys and agents that may read the brand may read its style. A brand stays context, never a permission ([ADR-0002](0002-brand-and-location-are-context-not-authorization.md)).

**How an image is made**

- **A person or an agent picks a layout, a format and the content:** the texts and, where the layout has a place for one, a photo from the library. They can't set a position, a size, a font or a colour outside the style.
- **Code draws it.** The same input always gives the same picture. A model may write the text or supply the photo, never draw or place the logo, the text or the layout.
- **Text is never cut or squeezed.** One that doesn't fit is refused, with how much does. So is one with a character the font lacks, with that character named.
- **Text stays readable.** The layout picks the text colour with enough contrast (WCAG AA) from the brand's colours. If no pair is good enough, saving the style says so and that layout can't be used.
- **The result is a normal image in the library.** It goes through the same checks, approval and publishing as any other. It keeps a note of the brand, the layout, their versions and the texts, so it can be made again with a change. If its photo has the AI label, the image has it too, and a label that can't be cleared on the photo can't be cleared on the image.
- **Words in an image count as text.** If an agent or the assistant wrote them, every post that uses the image counts as agent-written and needs an approval (ADR-0100), also when a person made the image or edited the words first.
- **An image never changes afterwards.** A new logo or an improved layout counts for new images only. Approved and scheduled posts stay exactly as they were approved.

**What agents get**

- `get_brand_context` also returns the style: tone, colours, fonts and the layouts with their text limits.
- `make_brand_image` makes one image. It needs `media:write`, takes an idempotency key, and the REST API has the same route.
- **It needs access to the whole workspace,** for members too, because the media library does today and photos belong to no brand. Someone restricted to some brands reads their style but makes no images.
- **The tone guides, code doesn't check it.** It is passed on as marked, untrusted text like saved texts are, so nothing written there gives an agent a right. The person who approves judges the tone.

**The built-in assistant** ([ADR-0099](0099-built-in-assistant-drafts-only.md)) gets the tone as part of the brand's stored data. It may propose a layout and its texts; the image is made when a person asks for it.

**Security:** a logo passes the same checks as any image, and SVG stays banned. Texts are drawn as plain text, never read as markup. Drawing runs without network access and with limits on size and time.

How many layouts there are, how they look, which formats and fonts come first, and which library draws them stay two-way doors.

## Why

[Goal](../GOAL.md) outcome 4 is that a brand is defined once and followed exactly, and it left open what a style holds and how an image is put together. Image models get logos and letters wrong, so only code can keep that promise. It is a one-way door because brands fill this in, agents build on it, and images are remade from what is stored.

The maintainer chose ready layouts, filled by the brand, on 2026-12-23. They give someone without design skills a good result, and own layouts can come later on top of the same style.

## Rejected

- **Brands build their own layouts in a form.** More freedom, but much more to build and test, and it leads towards the design editor that [Scope and risks](../architecture/10-scope-and-risks.md#non-goals) rules out.
- **Upload templates from a designer.** The exact look, but it needs design skills, and template files can carry code or load things from outside.
- **Only store the style and let agents make images elsewhere.** Nothing would make the image follow the brand.
- **An image model that gets the style as instructions.** It draws the logo differently each time.
- **Redraw existing posts when the style changes.** A person would have approved one picture and another would go out.

## Consequences

- **A brand with its own paid font can't use it yet.** It picks the closest one from the set. Font files are a known way to attack a program, and their licences differ, so uploading them needs its own decision.
- Kronaut doesn't stop a post with an image made elsewhere. The promise covers images made from a layout.
- An agent restricted to one client's brand can't make images until the media library knows which brand a photo belongs to. An agency with one workspace per client isn't affected.
- Videos get no layouts yet.
- When this is accepted, the open decision for outcome 4 leaves GOAL.md. The glossary gains Brand style and Layout.
- The shipped fonts go into the third-party notices ([Licensing](../architecture/12-licensing.md)).

## Revisit when

- brands ask for their own font or their own layouts;
- people often change the finished image in another tool before they post it;
- a network's main format is video and brands ask for the same there.
