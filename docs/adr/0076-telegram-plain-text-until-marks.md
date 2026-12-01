# ADR-0076: Telegram sends plain text until the editor has marks

- **Status:** Accepted
- **Date:** 2026-12-01
- **Deciders:** Frederik Schlentc
- **Area:** Providers
- **Spec:** [Provider facts](../reference/provider-facts.md), [Provider contract](../architecture/03-provider-contract.md)
- **Amends:** [ADR-0075](0075-telegram-workspace-bot.md) (its Publishing bullet)

## Context

ADR-0075 says Telegram text goes through `sendMessage` "with `entities` built from the ProseMirror JSON (never `parse_mode`)". Building the Telegram provider showed that Kronaut's ProseMirror schema has no marks yet: no bold, italic, code or links as marks. A post's text is therefore plain text with line breaks, and an `entities` list built from it would always be empty. Telegram turns bare URLs into links by itself.

## Decision

- **Until the ProseMirror schema gains marks, Telegram sends `text` without `entities`.**
- **`parse_mode` stays banned.** Kronaut never sends HTML or Markdown to Telegram.
- When the schema gains marks, the Telegram provider maps them to `entities`. Offsets and lengths are in UTF-16 code units (provider-facts, Telegram). That change lands together with the marks.

## Options considered

- **Chosen:** plain text now; `entities` with the marks.
- Rejected: an `entities` builder now. It would always return an empty list and add code with nothing to test against.
- Rejected: `parse_mode` with escaped text. It reintroduces markup that Kronaut's content rules exclude, and any escaping mistake changes what is posted.

## Consequences

- Telegram posts look exactly as typed: no formatting, links detected by Telegram.
- Whoever adds marks to the schema must also update every provider that can format text; Telegram is one of them.
- Revisit when: the ProseMirror schema gains its first mark.
