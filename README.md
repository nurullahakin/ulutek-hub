# Ulutek Hub

A one-page dashboard summarising [Ulutek Teknopark](https://ulutek.com.tr/) (Bursa): key numbers, upcoming events, latest news, today's lunch, contact details and quick links.

The data is scraped from ulutek.com.tr into `data/site.json`; the page just reads that file.

## Setup

Needs Node 18+.

```sh
npm install
npm run scrape     # refresh data/site.json
```

Then serve the folder with any static server, e.g.:

```sh
npx http-server .
```

Opening `index.html` directly from disk won't work: the browser blocks loading the JSON file.

## Refreshing the data

Run `npm run scrape` whenever you want fresh data. If the site's layout changes and the scrape comes back empty, the existing `data/site.json` is kept and the command exits with an error.

The stats under the quick links only exist as images on the site, so they're typed by hand into `data/highlights.json`. The scrape warns when those images change.

## Screenshot

![Screenshot](screenshot.png)
