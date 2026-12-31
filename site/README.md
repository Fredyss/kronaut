# Website

The public page of Kronaut at kronautai.com: plain static files with no build step. Serve this folder as it is and leave out this README.

- **Look at it:** `npx serve site`, or any other static file server. Opening `index.html` from the disk doesn't work, because paths start at the root.
- **No inline code:** styles are in the `.css` files (`noscript.css` loads only without JavaScript) and scripts in `main.js`, so the server can send a policy that allows only its own files. Keep it that way.
- **One home per fact:** prices stand in `index.html` in the plans, the FAQ, the two descriptions and the structured data (offers and FAQ), and in `llms.txt`. Change all of them together.
- **Operator and contact:** FRTZ and team@kronautai.com stand in the contact section, the footer and the structured data of `index.html`, in `llms.txt` and in `privacy.html`.
- **Privacy policy:** `privacy.html`, served as `/privacy`, which Meta's app settings point to. It holds the company's registered details, the data Kronaut reads and how long it is kept. When a change adds data, a recipient or another retention time, change it and its date in the same PR.
- **Email links:** each stands between `<!--email_off-->` and `<!--/email_off-->`. Without them Cloudflare hides the address from visitors and crawlers that run no script.
- **App pictures:** `calendar`, `approval` and `composer` in `img/` are screenshots of the real app filled with sample posts. The `clip-*` and `step-*` files are cut from them. Take new ones when those screens change.
- **Photos and video:** from [Pexels](https://www.pexels.com/license/). The brands named in the sample posts are made up.
- **Only what the app does:** the page never promises more than the current version. When a network has published its first real post, mark it live in `index.html` and `llms.txt`.
- **Docs links:** they go to docs.kronautai.com, built from `apps/docs`. Put the docs online before this page, or together with it.
- **Language:** English only for now. The app itself also speaks Slovak and Czech.
- **Font:** Geist, SIL Open Font License 1.1, the same file the app uses.
