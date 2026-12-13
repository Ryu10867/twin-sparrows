# Twin Sparrows Organic Foods — website

Two-sided landing page (Edible Oil / Hair Oil) → 3D bottle showcase → a scroll-driven 3D "how we make it" journey
(seed in the earth → plant → harvest → churning in the wooden ghani → filtering → bottling) → product page with a 3D
pack you can spin, then: wood-pressed vs refined comparison, our promise (the pamphlet's five points), **visit our
store** (don't fall for fakes · come watch it being churned · address, call, directions, QR code, pamphlet discount),
how to use, a 3-tap oil finder, FAQ, "Still confused about what to buy? Ask Gubbi" and contact.

**Gubbi** (Kannada for *sparrow*) is the chat assistant in the bottom-left corner. Visitors type or *say* things like
"I want to lose weight, which oil is best?" or "my hair is falling" and Gubbi types back an answer with the right oils
as cards: pick a size, **Add to order**, or watch how it's made. It works out pack sizes from how many people are at
home, suggests a second oil after something is added (rotating two oils is genuinely better for you), and every
answer ends at an oil they can buy. It stays honest on purpose: no oil is promised to burn fat, cure anything or
regrow hair; for health conditions it says to ask a doctor. It also pops up a short nudge at the right moments (once a
visit each, at most 3): a hello, "not sure which size?" when someone lingers on the buy panel, and when they switch
to hair oils.

The journey is always part of the page's normal scroll, right under the bottles: it shows the range's first oil
(groundnut / amla) until the visitor picks another bottle, or one of the "Or follow" chips on its title card.
The pamphlet's content is used as information only — those sections use the site's own fonts, colours and icons.

Brand, contacts and the five edible oils come from the company pamphlet (Twin Sparrows Organic Foods, Pure for Sure,
opposite Venkataramana Temple, Ananth Nagar, Electronic City, Bengaluru 560100, +91 77600 41834).

## Run it locally
Double-click **start.cmd** (or run `node serve.js`) and open http://localhost:5173.
It must be served over http — opening `index.html` directly from disk will not load the 3D modules.

## Customer accounts and sign-in emails
Visitors can **create an account** or **sign in** at `login.html` (the "Sign in" link at the top right of the shop;
on phones it's the round person icon). They sign in with their email *or* mobile number. Once signed in, the header
shows their first name, and every WhatsApp order from the basket already has their name and mobile number filled in.

**You get an email every time someone creates an account or signs in**: name, email, mobile, time (IST), device
(e.g. "Chrome on Android phone"), IP address, and a "Message on WhatsApp" button. To switch it on:

1. Copy `server/mail.config.example.json` to `server/mail.config.json`.
2. `notifyTo`: the inbox that should get the alerts (several addresses: separate them with commas).
3. `smtp.user` / `smtp.pass`: the Gmail account that *sends* them (it can be the same address). Gmail needs an
   **App Password**, not your normal password: turn on 2-Step Verification, then create one at
   https://myaccount.google.com/apppasswords and paste the 16 letters as `pass`.
4. Check it: `node server/users.js test-email`. No restart needed; the settings are read fresh for every alert.

Until email is set up nothing is lost: every sign-in, new account and failed attempt is written to
`server/data/auth-events.log`. A visitor who is still signed in from an earlier visit (sessions last 30 days)
doesn't trigger a new alert. Only an actual sign-in does.

**Looking after accounts** (run in this folder):

| Command | What it does |
|---|---|
| `node server/users.js list` | every customer: name, email, mobile, joined, last sign-in, number of sign-ins |
| `node server/users.js reset 98765 43210` | someone forgot their password: prints a new temporary one to send them on WhatsApp |
| `node server/users.js remove someone@gmail.com` | delete an account |
| `node server/users.js test-email` | send a sample alert to check the email settings |

**Private files.** Customer accounts are in `server/data/users.json`. Passwords are stored only as scrypt hashes, so
nobody can read them, you included. Sessions are in `server/data/sessions.json` and the email password is in
`server/mail.config.json`. The server never sends anything under `server/` (or `node_modules/`, `serve.js` and so on)
to a browser; it only serves the public pages, `css/`, `js/`, `fonts/` and `vendor/`. Keep `server/data/` and
`server/mail.config.json` out of anything public (they're in `.gitignore`), and back up `server/data/` now and then.

Security built in: sign-in cookie is HttpOnly + SameSite (+ Secure on https); 10 wrong passwords from one connection,
or 8 for one account, lock sign-in for 15 minutes; at most 6 new accounts per connection per hour; requests from other
websites are refused; "wrong password" and "no such account" give the same answer.

## Put it online
**With accounts** (needs Node.js 18+ on the host, e.g. Render, Railway, a VPS or any host that runs Node): upload the
folder, run `npm install` once, then start it with `node serve.js`. The host's `PORT` is picked up automatically.
Behind the host's proxy set the environment variable `TRUST_PROXY=1` so alerts show the visitor's real IP address
and the sign-in cookie is marked Secure on https. The host must keep files between restarts (a "persistent disk"), or
the accounts in `server/data/` are lost when it restarts.

**Without accounts**: it still works as a plain static site on GitHub Pages, Netlify, Vercel, Cloudflare Pages or
regular web hosting. The "Sign in" link hides itself when there is no account server behind it.

After it is online, change `og:image` in `index.html` to the full address (e.g. `https://yoursite.in/og-image.png`)
so WhatsApp / Instagram link previews show the picture.

## What to edit
Almost everything lives in **`js/data.js`**:

| What | Where |
|---|---|
| Company name, tagline, phone, WhatsApp number, address, Google Maps link, pamphlet offer | `BRAND` at the top |
| Products, names, colours, benefits, sizes, badges | `PRODUCTS.edible` / `PRODUCTS.hair` |
| Process step text and the little fact chips | each product's `steps` |
| Seed-to-harvest text (5 growth steps per oil) | `GROW_COPY` |
| How each plant grows, the spinning ingredient, the Day/Month/Year counter | `GROW` |
| "Our promise" heading and the five badges (icon, colour, text) | `MODES.edible` / `MODES.hair` (`promiseTitle`, `promise`) |
| Wood-pressed vs refined panel | `COMPARE` |
| How to use (kitchen uses / champi ritual) | `RITUALS` |
| Oil finder questions and which oil each answer points to | `FINDER` |
| Questions & answers | `FAQ` |
| What Gubbi (the chat) says, and the words it understands | `TOPICS` and `ALIASES` in **`js/assistant.js`** |

The "Visit our store" section and the footer are in `index.html`; their address, phone and links are filled in from
`BRAND`. The logo (two sparrows on a branch) is drawn in code in `js/logo.js` — the same drawing is used on the page,
the loading screen and the 3D bottle labels. `favicon.svg`, `apple-touch-icon.png` and `og-image.png` were rendered
from it.

**Please check before going live:**
- **WhatsApp** is assumed to be the same number as the phone on the pamphlet (`BRAND.whatsapp`).
- **Directions:** `BRAND.maps` searches Google Maps for the address. Best: open the store in Google Maps → Share →
  Copy link, and paste that link there (the QR code on the page updates by itself). The pamphlet's own QR code was too
  blurry in the photo to read.
- **Hair oils** are not on the pamphlet — that whole side (6 oils) is still example content. Remove it or replace it
  with the real range.
- Sizes, badges (Bestseller / Trending), the process facts ("Below 45 °C", "Rested 2–3 days"), the comparison claims
  about refined / mass-market oils, the shelf life in the FAQ ("9–12 months") and delivery wording.

**Ordering:** "Add to order" collects oils and sizes in a basket (kept in the visitor's browser). The floating button
becomes "Your order (n)" and sends one WhatsApp message listing everything, with blanks for name and city (signed-in
customers get their name and mobile number filled in).
No payments are taken on the site — you confirm price and delivery on WhatsApp.

Pack sizes drive the 3D pack on the product page: `ml`/`L` sizes show a bottle scaled to the volume, 5 L and up a
plastic jar, and any size containing "tin" a printed tin.

## Smooth on slow laptops
`js/perf.js` picks a quality level for each device and keeps an eye on the frame rate:

- **high** (dedicated graphics cards): full glass refraction, glow, sharp shadows.
- **mid** (Iris Xe / Radeon integrated, Apple, phones): same look at a slightly lower resolution.
- **low** (Intel UHD/HD and unknown GPUs): plain glass, no glow, no frosted-glass blur — about 4× lighter.
- While you browse, if the frame rate drops it lowers the 3D resolution, then switches off the glow, then the
  refracting glass. If there is headroom again it slowly sharpens back up.

**No freezes between steps** (`js/warm.js`): on Windows the graphics driver finishes building each 3D object's shader
on its first real draw — on integrated graphics that froze the page for 0.3–1.6 s whenever a new journey step (or the
product bottle) scrolled into view. Now every upcoming object is drawn once ahead of time into a single pixel, in small
pieces, only while the visitor is reading (not scrolling). Measured on this laptop's Intel graphics: worst pause while
scrolling the whole journey went from ~3.6 s to ~0.4 s.

Try a level yourself with `?q=low`, `?q=mid` or `?q=high` in the address. Add `?perf` to log what was picked.

## How the 3D works (for developers)
- `js/perf.js` – quality level + frame-rate governor (above).
- `js/warm.js` – draws upcoming objects once, off-screen, so they never stall on first view (above).
- `js/logo.js` – the Twin Sparrows mark, as SVG (page) and canvas drawing (bottle labels).
- `js/hero.js` – the two morphing oil drops on the landing screen.
- `js/bottle.js` – the realistic bottle (refracting glass, oil shader, foil label, knurled cap, dropper), the 5 L jar
  and 15 L tin, plain-glass fallbacks, and the spinnable pack on the product page.
- `js/showcase.js` – the row of 3D bottles (reflections, drift-and-snap, spin on scroll, click to open, glow).
- `js/post.js` – safety pass that keeps the glow from blowing out.
- `js/grow.js` – seed → roots → shoot → plant → flowers/fruit → harvest on a cut-away earth block.
- `js/process.js` – renderer, camera path through the stands, per-stand camera for the portrait frame, lighting,
  warm-up (first two stands before the journey opens, the rest while the visitor reads).
- `js/stations.js` – one procedural diorama per step type: `harvest`, `crack`, `clean`, `dry`,
  `press` (`ghani` — wooden spout into a clay bowl, like the store's / `stone` / `expeller`), `filter`, `settle`,
  `infuse`, `bottle`, `final`.
- `js/cursor.js` – the oil-drop cursor (mouse/trackpad only).
- `js/sections.js` – compare slider, how-to-use cards, oil finder, FAQ, word-by-word heading reveals.
- `js/order.js` – the order basket and its WhatsApp message.
- `js/assistant.js` – Gubbi's brain: understands a question (typos, Hindi/Kannada/Tamil words for the oils, "family
  of 4"), picks the oils, writes the answer. Runs in the browser — no server, no API key, no cost per chat.
- `js/chat.js` – Gubbi's chat window, nudges, the "Still confused?" box, product cards that add to the basket.
- `js/voice.js` – voice questions. Chrome, Edge, Safari and phones use the browser's own speech recognition (the
  words appear live while you talk; those browsers send the audio to their own speech service). Opera / Opera GX,
  Firefox and Brave don't have one, so there a small speech model (Whisper tiny, ~40 MB) is downloaded once from
  jsDelivr / Hugging Face the first time someone taps the mic, and runs on their device. These are the only outside
  servers the site ever uses, and only in that case. Try it with `?voice=local` (or `?voice=native`).
- `login.html` + `css/login.css` + `js/login.js` – sign in / create account / signed-in page.
- `js/account.js` – the header's "Sign in" / first-name link; tells the order basket who is signed in.
- `serve.js` – the server: public files only, plus `/api/*` → `server/auth.js` (register, login, logout, me).
  `server/store.js` keeps accounts and sessions, `server/notify.js` sends the alert emails (nodemailer) and writes the
  log, and `server/users.js` is the command-line tool above.
- `js/main.js` – page wiring: brand/contact details, liquid transitions, smooth wheel scrolling, scroll effects,
  product page, store QR code, warm-up scheduling.
- Everything is built from code (no 3D model files), using three.js r160 in `vendor/`. The QR code uses
  qrcode-generator 1.4.4 (MIT, `vendor/qrcode.min.js`), loaded only when the store section is near.
- Fonts (Fraunces, Manrope, Anton, and Courgette for the wordmark — free SIL Open Font License; `fonts/` also still
  holds an unused Kalam file from an earlier version) are self-hosted in `fonts/` via `css/fonts.css`, so the site needs no outside servers (except the voice model above, in browsers without built-in speech recognition).

Preview helpers: `?product=groundnut&p=3` jumps straight to step 4 of groundnut
(`p=-1` is the intro shot); `?mode=hair` opens with hair oils selected; `?shot=1` turns off transitions
(for screenshots); `?debug` exposes the page state as `window.__dbg`.
