# Website

The public page of Kronaut at kronautai.com: plain static files with no build step. Serve this folder as it is and leave out this README.

- **Look at it:** `npx serve site`, or any other static file server. Opening `index.html` from the disk doesn't work, because paths start at the root.
- **No inline code:** styles are in the four `.css` files and scripts in `main.js`, so the server can send a policy that allows only its own files. Keep it that way.
- **One home per fact:** prices stand in `index.html` three times (plans, FAQ, structured data) and in `llms.txt`. Change all of them together.
- **App pictures:** `calendar`, `approval` and `composer` in `img/` are screenshots of the real app filled with sample posts. The `clip-*` and `step-*` files are cut from them. Take new ones when those screens change.
- **Photos and video:** from [Pexels](https://www.pexels.com/license/), without visible brands. The brands in the sample posts are made up.
- **Font:** Geist, SIL Open Font License 1.1, the same file the app uses.
