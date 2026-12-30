# Calendar post menu

## Sub-features

- The **Post options** button on each calendar entry opens a menu: Open, Stats (only once a destination is published), Edit, Duplicate, Preview and Delete.
- Edit and Duplicate open the composer dialog over the calendar. Delete asks for confirmation and shows a **Post deleted** toast.

## How a user gets there

- Calendar (`/`), any view. The drive uses the list view of the day a week ahead.
- The options button is invisible until hover on a pointer device; it still takes a click.

## Driving it

- Schedules a post to act on, then opens its menu.
- Previews it and closes the preview.
- Duplicates it, closes the composer dialog of the copy and sees two entries with the text.
- Chooses Delete and reads that the post can't be brought back, then confirms and sees one entry left.

## Gotchas

- **Stats** never shows: nothing publishes in this instance.
- Near the bottom of a short viewport the menu opens upwards; the e2e spec in `compose.e2e.ts` covers that case.
- Two entries share a name after a duplicate, so locators take `.first()`.
