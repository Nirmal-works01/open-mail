# Mail Engine — Marketing Website

Static, dependency-free marketing site for [Mail Engine](../README.md), built to be deployed as its own Vercel project.

```
website/
├── index.html          # Landing page (SEO meta, JSON-LD structured data)
├── 404.html            # Branded not-found page (noindex)
├── assets/
│   ├── styles.css      # Design system + fluid responsive layout
│   ├── main.js         # Nav, tabs, copy, reveals, scroll spy, star count
│   ├── favicon.svg
│   └── og-image.jpg    # Social share image (1392×752)
├── robots.txt
├── sitemap.xml
└── vercel.json         # Clean URLs, security headers, asset caching
```

## Page structure

The landing page is organised as numbered sections so visitors can jump straight to what they need:

| Section | Anchor | Contents |
|---------|--------|----------|
| Hero | `#top` | Positioning, deploy/star CTAs, rendered welcome-email preview |
| Providers | — | Resend, Brevo, and SMTP compatibility strip |
| 01 Features | `#features` | Six capability cards |
| 02 How it works | `#how-it-works` | Three-step flow plus request-lifecycle diagram |
| Stats | — | Adapters, templates, tests, license |
| 03 Quick start | `#quick-start` | Clone → configure → run → send, env-var table, GitHub repo card |
| 04 Templates | `#templates` | All ten templates with their keys |
| 05 Developer experience | `#api` | cURL / Node / PHP / Java tabs, response, endpoint list |
| 06 Security | `#security` | Hardening checklist |
| 07 Documentation | `#docs` | Links to every guide in `docs/` |
| 08 FAQ | `#faq` | Expandable questions (also emitted as FAQPage JSON-LD) |
| CTA | `#get-started` | Deploy and quick-start actions |

The GitHub repository card shows the real repo URL, license, test count, and links to the README, contributing guide, issues, and license. A star count is fetched from the public GitHub API in `main.js`; if the request fails or is rate limited, the static fallback text stays in place.

## Deploy on Vercel

The repository root already deploys the API, so deploy this site as a **separate Vercel project**:

1. In Vercel, choose **Add New → Project** and import the repository.
2. Set **Root Directory** to `website`.
3. Framework Preset: **Other**. Leave build command and output directory empty (static files are served as-is).
4. Deploy.
5. Add your production domain under **Settings → Domains**.

`website/vercel.json` applies automatically because it lives at the project root for this deployment.

## After deploying: set the canonical URL

Before going live on a custom domain, replace the placeholder `https://mail-engine.vercel.app` with your real production URL in:

- `index.html` — `<link rel="canonical">`, `og:url`, `og:image`, `twitter:image`, and the `url` fields in the JSON-LD blocks
- `robots.txt` — `Sitemap:` line
- `sitemap.xml` — `<loc>` value
- `404.html` — no absolute URLs, nothing to change

Then redeploy.

## SEO checklist (already implemented)

- Unique title and meta description; canonical URL
- Open Graph and Twitter Card tags with image dimensions and alt text
- `SoftwareApplication`, `WebSite`, `HowTo`, and `FAQPage` JSON-LD
- Semantic landmarks, single `h1`, ordered heading hierarchy
- `robots.txt` + `sitemap.xml`
- Mobile viewport with `viewport-fit=cover`, theme color, favicon
- Accessible: skip link, keyboard tabs, focus styles, ARIA states, reduced-motion support
- Fast: no frameworks, no tracking scripts, two font families, CSS-only visuals

## Responsive behaviour

Layout is fluid between breakpoints rather than pinned to fixed widths:

- `1080px` — two-column feature grid, stacked code panel
- `980px` — navigation collapses to the mobile menu, hero stacks
- `760px` — single-column steps, two-column stats and footer
- `620px` — full-width CTAs, single-column templates, compact terminal
- `420px` — smallest phones: tighter gutters, single-column docs/footer

Floating hero chips move inside the card bounds on small screens so nothing overflows horizontally. The mobile menu scrolls inside the viewport and locks body scroll while open.

## Verify after deploying

- [Google Rich Results Test](https://search.google.com/test/rich-results) for the structured data
- [PageSpeed Insights](https://pagespeed.web.dev/) for Lighthouse SEO/performance
- [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) for the Open Graph card

## Local preview

Any static server works, for example:

```bash
npx serve website
```

or:

```bash
cd website && python -m http.server 8080
```
