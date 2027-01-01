# Glossary

Use these terms in every catalog so the UI speaks one language. English is the source; Slovak and Czech are written for native readers, not translated word for word.

| English | Slovak | Czech | Notes |
|---|---|---|---|
| post | príspevok (2–4 príspevky, 5+ príspevkov) | příspěvek (2–4 příspěvky, 5+ příspěvků) | One piece of content, with its variants per destination. |
| channel | kanál | kanál | A connected social account or page. |
| connect / reconnect | pripojiť / znova pripojiť | připojit / znovu připojit | Linking a channel through the network's sign-in. |
| network | sieť | síť | Bluesky, Instagram and the like, as the user sees them. Code calls it a provider. |
| handle | používateľské meno | uživatelské jméno | The account's @name on a network. |
| schedule (verb) | naplánovať | naplánovat | Never "rozvrh"; that is a timetable. |
| scheduled | naplánovaný | naplánovaný | |
| approval | schválenie | schválení | The step before a post can be scheduled. |
| approve | schváliť | schválit | |
| standing approval | trvalé schválenie | trvalé schválení | A person's approval ahead of time for one API key, one channel and a time window. |
| workspace | pracovný priestor | pracovní prostor | Holds channels, posts and members. |
| sign in / sign out | prihlásiť sa / odhlásiť sa | přihlásit se / odhlásit se | |
| password | heslo | heslo | |
| passkey | prístupový kľúč | přístupový klíč | The key on a device that signs a person in. Never "kľúč" alone; that is an API key. |
| draft | koncept | koncept | A post that is saved but not scheduled. Never "návrh"; that reads as a proposal. |
| publish / publish now | uverejniť / uverejniť hneď | zveřejnit / zveřejnit hned | Sending a post to its channels; "now" means as soon as possible, without a time. |
| alt text | alternatívny text | alternativní text | The image description for people who can't see it. Not "popis", which is the caption. |
| cover | titulný obrázok | úvodní obrázek | The picture people see before they play a video. Never "obálka". |
| calendar | kalendár | kalendář | The week, month and list views of scheduled posts. |
| drafts | koncepty | koncepty | The list of posts with no scheduled time; plural of "draft". |
| time zone | časové pásmo | časové pásmo | An IANA zone such as Europe/Bratislava; never "zóna". |
| reply | odpoveď | odpověď | A later item of a reply chain, published under the main post. |
| first comment | prvý komentár | první komentář | A comment the channel posts under its own post. |
| evergreen post | nadčasový príspevok | nadčasový příspěvek | A post in the pool that refills free queue slots with copies. |
| analytics | štatistiky | statistiky | The counts a network reports for a published post or a channel. |
| follower | sledovateľ (sledovatelia) | sledující | An account that follows a channel. |
| insights | podrobné štatistiky | podrobné statistiky | The extra counts a Meta network gives only with its insights permission. |
| reach | dosah | dosah | Unique accounts that saw a post, as the network estimates it. |
| saves | uloženia | uložení | Times people saved a Pin to one of their boards. Not "záložky", which are bookmarks. |
| link clicks | kliknutia na odkaz | kliknutí na odkaz | Clicks from a post through to its link. |
| tag | štítok (2–4 štítky, 5+ štítkov) | štítek (2–4 štítky, 5+ štítků) | An internal label for finding and grouping posts, never published. Not a hashtag. |
| YouTube tag | tag (2–4 tagy, 5+ tagov) | tag (2–4 tagy, 5+ tagů) | A keyword published with a YouTube video. Never "štítok" or "štítek"; those are Kronaut's own tags. |
| saved text | uložený text | uložený text | Reusable text kept for the workspace, inserted into a post while writing it. |
| feed | zdroj (RSS) | zdroj (RSS) | An RSS or Atom feed whose new items become posts. Never "kanál"; that is a channel. |
| short link | skrátený odkaz | zkrácený odkaz | The redirect a shortener makes for a long link in a post. |
| shortener | skracovač | zkracovač | The service, Dub or Kutt, that makes short links. |
| brand | značka | značka | A client or brand that groups channels; it can have its own approval rules. |
| archive / restore (a brand) | archivovať / obnoviť | archivovat / obnovit | An archived brand stays in history but can't take channels. |
| workspace export | export pracovného priestoru | export pracovního prostoru | A copy of one workspace for its owner. Never "záloha"; that is a backup of the whole server. |
| group | skupina (2–4 skupiny, 5+ skupín) | skupina (2–4 skupiny, 5+ skupin) | A saved set of channels the composer adds at once. It never grants access; not a brand. |
| operator | prevádzkovateľ | provozovatel | Whoever runs this Kronaut server. |
| style (of a brand) | štýl | styl | A brand's logo, colors, fonts, layouts and tone. |
| layout | rozloženie | rozvržení | A ready arrangement that a brand image fills. Never "template"; that is a saved text. |
| brand image | obrázok značky | obrázek značky | An image made from a layout in the brand's style. |
| tone | tón | tón | How a brand writes; agents read it. |
| broker | broker | broker | The separate part of Kronaut that uses stored secrets. Kept as it is: the server's container has the same name. |
| preset | prednastavenie (2–4 prednastavenia, 5+ prednastavení) | přednastavení | A group's starter text and channel settings for new posts. Not "predvoľba", which is a user preference, nor "šablóna", which is a template. |
| starter text | úvodný text | úvodní text | The saved text a new post for a group starts with. |

## Style

- Address the user formally (vy / vykání) in sk and cs.
- Count messages always use plural variants (`one`, `few`, `many`, `other`); never pick a form in code.
- Dates and numbers come from `Intl` or Temporal with the active locale.
