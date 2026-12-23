# Ulutek Hub

A one-page dashboard summarising [Ulutek Teknopark](https://ulutek.com.tr/) (Bursa): key numbers, social media profiles, upcoming events, latest news, today's lunch, contact details, the team, board and partners, photos and quick links.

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

A GitHub Action scrapes twice a day (around 09:00 and 15:00 Turkey time) and commits `data/site.json` when something changed (Actions tab → Scrape → Run workflow to run it now). Locally, run `npm run scrape`. A scrape is light: 10 page requests (home, news list, contact, lunch menu, team, board, partners, three about pages) plus one per listed event (3 now), plus one per social account and its avatar, one after another. Facebook and Instagram open in a headless Chrome, as some of their numbers only appear after JavaScript runs. If the site's layout changes and the scrape comes back empty, the existing `data/site.json` is kept and the command exits with an error.

The extra stats under "Sayılarla Ulutek Teknopark" were images on the old site, typed by hand into `data/highlights.json`. The redesigned site (December 2026) no longer shows them, so they can't be checked any more.

## Screenshot

![Screenshot](screenshot.png)
