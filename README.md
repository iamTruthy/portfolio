# Jerry Kaizer — Portfolio

A single-page portfolio site. Plain HTML, CSS, and JavaScript — no build step, no
framework, no dependencies. It deploys to Vercel (or any static host) as-is.

## Files

```
portfolio/
├── index.html      # all the page markup
├── styles.css      # styles
├── app.js          # interactions (welcome rotation, scroll-spy, panels, books carousel)
├── covers/         # book cover images (1.png … 6.png)
└── README.md
```

## Run it locally

Just open `index.html` in a browser, or serve the folder:

```bash
# Python
python3 -m http.server 8000
# then visit http://localhost:8000

# or Node
npx serve .
```

## Before you ship

1. **Book covers.** `covers/1.png … 6.png` hold the current covers, in this order:
   1 Project Hail Mary · 2 Shoe Dog · 3 King Leopold's Ghost ·
   4 There Is No Antimemetics Division · 5 Russia and the West Under Lenin and Stalin ·
   6 To Kill a Mockingbird. To swap one, replace the file with the same name. Any image
   shape works; they're cropped to fit.

2. **Résumé PDF.** The "Download full PDF" button points at `resume.pdf`. Add that file
   to the folder, or change the `href` in the résumé section of `index.html`.

## Deploy to GitHub + Vercel

**1. Put it on GitHub**

```bash
cd portfolio
git init
git add .
git commit -m "Portfolio site"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

(Or create the repo first on github.com, then run the `remote add` / `push` lines.)

**2. Deploy on Vercel**

- Go to vercel.com and sign in with GitHub.
- Click **Add New → Project**, import the repo you just pushed.
- Framework preset: **Other** (it's a static site). Leave build command and output
  directory empty.
- Click **Deploy**.

Vercel gives you a live URL in a few seconds, and redeploys automatically every time
you push to `main`. To use your own domain, add it under the project's
**Settings → Domains**.

## Notes

- Fonts (Geist Mono, Caveat) load from Google Fonts. If you'd rather not depend on an
  external request, self-host them and update the `<link>` in `index.html`; the design
  falls back to a system monospace if the request is blocked.
- No `package.json` and no build — Vercel serves the files directly, so there's nothing
  to install.

## Books poll

The books page has a "Physical books or ebooks?" poll. Votes are counted by `api/poll.js`, a Vercel function. It stores totals in Upstash Redis, added free from the Vercel Marketplace. Each visitor gets one vote, checked by IP address (stored only as a salted hash) and by a device id kept in the browser.

Setup in Vercel: Project → Storage → Create Database → Upstash for Redis (free plan) → connect it to this project, then redeploy. Optional: add a `POLL_SALT` environment variable with any random text.
