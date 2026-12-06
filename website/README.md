# Mail Engine — Marketing Website

Static, dependency-free marketing site for [Mail Engine](../README.md), built to be deployed as its own Vercel project.

```
website/
├── index.html          # Landing page (SEO meta, JSON-LD structured data)
├── 404.html            # Branded not-found page (noindex)
├── assets/
│   ├── styles.css      # Design system + responsive layout
│   ├── main.js         # Nav, tabs, copy buttons, scroll reveals
│   ├── favicon.svg
│   └── og-image.jpg    # Social share image (1392×752)
├── robots.txt
├── sitemap.xml
└── vercel.json         # Clean URLs, security headers, asset caching
```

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
- `SoftwareApplication`, `WebSite`, and `FAQPage` JSON-LD
- Semantic landmarks, single `h1`, ordered heading hierarchy
- `robots.txt` + `sitemap.xml`
- Mobile viewport, theme color, favicon
- Accessible: skip link, keyboard tabs, focus styles, ARIA states, reduced-motion support
- Fast: no frameworks, no tracking scripts, two font families, CSS-only visuals

After deploying, verify with:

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
