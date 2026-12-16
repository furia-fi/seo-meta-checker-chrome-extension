# SEO Meta One Click: free on-page SEO checker for Chrome

**Check any page's title tag, meta description, canonical, robots, hreflang, headings, Open Graph, schema markup, image alt texts and links in one click.** A lightweight Chrome extension (Manifest V3) with no dependencies, no tracking and no account.

![SEO Meta One Click popup showing the title tag and meta description with character and pixel lengths, canonical URL and robots status](docs/screenshot-overview.png)

## Why use it

Most SEO extensions are heavy, ask for access to every site you visit, or push a paid plan. SEO Meta One Click does one job: it shows the on-page SEO basics of the tab you are looking at, right away.

- **Runs only when you click it.** It uses the `activeTab` permission, so it can read a page only after you open the popup on it.
- **Sends nothing anywhere.** No analytics, no remote code, no servers. The only network request is the optional PageSpeed Insights check, and only when you press that button.
- **Small enough to read through.** Three files of plain JavaScript, HTML and CSS.

## Features

| Tab | What you see |
| --- | --- |
| **Overview** | Title tag and meta description with character count and estimated pixel width, canonical URL (self-referencing or not), meta robots / googlebot, number of H1s, `lang`, hreflang alternates, word count |
| **Headings** | H1–H3 outline in page order, with counts |
| **Social** | All Open Graph (`og:*`) and Twitter / X (`twitter:*`) tags, with missing essentials flagged |
| **Schema** | Every JSON-LD block with its `@type`s (including `@graph`), invalid JSON flagged, code viewable |
| **Images** | Images without an `alt` attribute, plus how many have an empty (decorative) alt |
| **Links** | Internal, external and `nofollow` link counts |

Plus:

- **Open in PageSpeed Insights** opens `pagespeed.web.dev` for the current URL.
- **Run PSI here** fetches the mobile performance score, LCP and CLS through the PageSpeed Insights API. An API key is optional; you can add one under settings ⚙, and it is stored in `chrome.storage.local` on your own computer only.
- **Copy results** copies a plain-text report you can paste into a ticket, a doc or a chat.
- Light and dark mode follow your system setting.

![Headings tab listing the H1, H2 and H3 outline of a page](docs/screenshot-headings.png)

![Schema tab showing the JSON-LD types found on a page and whether each block is valid JSON](docs/screenshot-schema.png)

## Installation

### From source (developer mode)

1. Download this repository: **Code → Download ZIP**, then unzip it. You can also run `git clone https://github.com/furia-fi/seo-meta-checker-chrome-extension.git`.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the folder that contains `manifest.json`.
5. Pin **SEO Meta One Click** from the puzzle-piece menu so it stays in your toolbar.

The same steps work in Edge (`edge://extensions`), Brave and other Chromium browsers.

## Usage

1. Open any `http` or `https` page.
2. Click the toolbar icon.
3. Move between the tabs. Lengths are colour-coded: green is within the usual range, amber is worth a look, red is missing.

Pages the browser protects (`chrome://` pages, the Chrome Web Store, the PDF viewer) cannot be read by any extension. The popup tells you when that happens.

### How the length checks work

| Element | Range used | Pixel estimate |
| --- | --- | --- |
| Title tag | 30–60 characters | Arial 20 px, about 580 px on desktop |
| Meta description | 70–160 characters | Arial 14 px, about 920 px on desktop |

Search engines truncate by pixel width rather than by character count, and they can rewrite snippets, so treat these numbers as guidance. To test wording before you publish, use the [SERP Snippet Preview Tool](https://github.com/furia-fi/serp-snippet-preview-tool).

## What this extension does not do

It reads the HTML as rendered in your tab. It does not see HTTP headers such as `X-Robots-Tag`, redirect chains or server logs, and it does not crawl other pages. Those belong in a full [technical SEO review](https://www.furia.fi/en/seo-en-2/technical-seo-and-the-issues-keeping-your-site-out-of-google/?utm_source=github&utm_medium=referral&utm_campaign=seo-meta-checker-chrome-extension). For a whole-site view with a prioritised fix list, see what an [SEO audit](https://www.furia.fi/en/seo-audit/?utm_source=github&utm_medium=referral&utm_campaign=seo-meta-checker-chrome-extension) covers.

## Permissions

| Permission | Why |
| --- | --- |
| `activeTab` | Read the current tab, only after you click the icon |
| `scripting` | Run the read-only collector function in that tab |
| `storage` | Remember your optional PageSpeed Insights API key |

There are no host permissions, no background service worker and no content scripts that run on their own.

## Project structure

```
manifest.json   Manifest V3 configuration
popup.html      Popup markup
popup.css       Styles (light and dark)
popup.js        Page collector + rendering + PSI + copy
icons/          Toolbar icons (SVG source included)
docs/           Screenshots for this README
```

## Related tools

- [SEO Content Analyzer](https://github.com/furia-fi/seo-content-analyzer): readability and keyword density checker
- [Website SEO Checker](https://github.com/furia-fi/website-seo-checker-cli): crawl a whole site for broken links, redirects and duplicate titles
- [SERP Snippet Preview Tool](https://github.com/furia-fi/serp-snippet-preview-tool): preview titles and meta descriptions before you publish
- [Schema Markup Generator](https://github.com/furia-fi/schema-markup-generator): create JSON-LD for Organization, LocalBusiness, FAQPage, Article and BreadcrumbList
- [robots.txt Tester & Sitemap Validator](https://github.com/furia-fi/robots-txt-tester-sitemap-validator): CLI for crawl rules and XML sitemaps

## About

SEO Meta One Click is built and maintained by [Furia](https://www.furia.fi/en/?utm_source=github&utm_medium=referral&utm_campaign=seo-meta-checker-chrome-extension), a Helsinki marketing agency that works on websites and [search engine optimization](https://www.furia.fi/en/search-engine-optimization/?utm_source=github&utm_medium=referral&utm_campaign=seo-meta-checker-chrome-extension). We use it in our own daily work.

Issues and pull requests are welcome.

## License

[MIT](LICENSE) © 2026 Furia Oy
