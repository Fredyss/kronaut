# Brand images

## Sub-features

- The style of a brand: logo for light and dark backgrounds, four colors, two fonts, the layouts it uses, the tone, and an example image that follows every change.
- Making an image in the media library from a layout, with a live preview, and making one again with a change.
- Downloading an image from the library, and starting a post with it.

## How a user gets there

- **Settings → Brands → Style** opens a brand's style (`/settings/brands/<id>`). Only owners and admins see Settings → Brands.
- **Make a brand image** on the media library (`/media`) opens the dialog. An image made there has **Make again with a change** in its panel.

## Driving it

- Adds a brand, uploads a logo drawn in the browser, checks the example image and saves the style.
- Makes a headline image from it and checks that its panel opens with the texts as alt text.
- Makes it again with another headline and downloads that one, without a new tab.
- Presses **Download** while the media address answers 503 and while it can't be reached, and checks that the app says so and that an alt text that isn't saved yet stays.
- Starts a new post with that image from its panel.

## Gotchas

- The example image is asked for 0.4 seconds after the last change, so wait for the image rather than for the network.
- A brand has no style until it has a logo, and **Save style** stays disabled until something changed.
- The drive leaves its brand behind; the name holds the run token.
