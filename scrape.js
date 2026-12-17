// Scrapes basic info from ulutek.com.tr into data/site.json.
// Safe to run repeatedly: the file is only replaced when the scrape looks complete.

import * as cheerio from "cheerio";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";

const BASE = "https://ulutek.com.tr";
const OUT = "data/site.json";
const HIGHLIGHTS = "data/highlights.json";

/**
 * @param {string} path
 * @returns {Promise<cheerio.CheerioAPI>}
 */
async function load(path) {
    const res = await fetch(BASE + path, { headers: { "User-Agent": "Mozilla/5.0 (ulutek-hub scraper)" } });
    if (!res.ok) {
        throw new Error(`${path}: HTTP ${res.status}`);
    }
    return cheerio.load(await res.text());
}

/** @param {string | undefined} href */
function abs(href) {
    return href ? new URL(href, BASE).href : null;
}

/** @param {string} s */
function clean(s) {
    return s.replace(/\s+/g, " ").trim();
}

/**
 * News and event cards share the same "flipbox" markup.
 * @param {cheerio.CheerioAPI} $
 * @param {string} heading Section heading text, e.g. "Haberler"
 */
function cards($, heading) {
    const section = $("h2.title").filter((_, el) => clean($(el).text()) === heading).closest(".container");
    return section.find(".by-flipbox-1").map((_, el) => {
        const card = $(el);
        const meta = card.find(".by-meta-row");
        return {
            title: clean(card.find(".by-title").text()),
            url: abs(card.find("a.by-btn").attr("href")),
            image: abs(card.find("img").attr("src")),
            date: clean(meta.has(".feather-calendar").find("span").first().text()) || null,
            place: clean(meta.has(".feather-map-pin").find("span").first().text()) || null,
        };
    }).get();
}

/**
 * Start time from the event's own page, e.g. "14:00". The site shows 00:00 when none was set.
 * One page at a time; a failed page only loses its time.
 * @param {{ url: string | null }[]} events
 */
async function addStartTimes(events) {
    for (const e of events) {
        e.time = null;
        try {
            const $ = await load(new URL(e.url).pathname);
            const time = clean($(".rbt-course-details-list-wrapper li").filter((_, li) => clean($(li).children().first().text()) === "Başlangıç Saati").find(".rbt-feature-value").text());
            e.time = /^\d\d:\d\d$/.test(time) && time !== "00:00" ? time : null;
        } catch (err) {
            console.warn(`No start time for ${e.url}: ${err.message}`);
        }
    }
}

/**
 * The highlight stats are typed by hand from slider images, so only check whether those images changed.
 * @param {cheerio.CheerioAPI} $
 */
async function checkHighlights($) {
    try {
        const { images } = JSON.parse(await readFile(HIGHLIGHTS, "utf8"));
        const current = $(".rbt-gif-banner-area img").map((_, el) => abs($(el).attr("src"))).get();
        if (current.join() !== images.join()) {
            console.warn(`Slider images changed; update ${HIGHLIGHTS} by hand:\n${current.join("\n") || "(none found)"}`);
        }
    } catch (err) {
        console.warn(`Could not check ${HIGHLIGHTS}: ${err.message}`);
    }
}

async function scrape() {
    const $ = await load("/");
    await checkHighlights($);
    const $c = await load("/iletisim");
    const $m = await load("/yemek-liste");

    const org = JSON.parse($c('script[type="application/ld+json"]').first().text());
    const addr = org.address ?? {};

    const stats = $(".rbt-counterup").map((_, el) => ({
        label: clean($(el).find(".title").text()),
        value: Number($(el).find(".odometer").attr("data-count")),
    })).get();

    const ecosystem = $(".banner-overlay-section h4.title a").map((_, el) => ({
        name: clean($(el).text()),
        url: $(el).attr("href") === "#" ? null : abs($(el).attr("href")),
    })).get();

    const quickLinks = $(".quick-access .user-list-wrapper a").map((_, el) => ({ name: clean($(el).find("span").first().text()), url: abs($(el).attr("href")) }))
        .get();

    // About 4 weeks of lunches; the page picks today's. Holidays have their name as the only item.
    const menu = $m(".ym-day").map((_, el) => ({
        date: $m(el).attr("data-date"),
        items: $m(el).find("li").map((_, li) => clean($m(li).text())).get(),
    })).get();

    const social = $(".footer-social a").map((_, el) => abs($(el).attr("href"))).get();

    const kep = $(".footer-contact li").map((_, el) => clean($(el).text())).get().find((t) => t.includes("kep.tr")) ?? null;

    return {
        scrapedAt: new Date().toISOString(),
        source: BASE + "/",
        name: org.name ?? "Ulutek Teknopark",
        description: org.description ?? $('meta[name="description"]').attr("content") ?? "",
        logo: org.logo ?? null,
        contact: {
            address: clean($c(".feather-map-pin").closest("div").parent().find("p").first().text()) || addr.streetAddress || null,
            phone: org.telephone ?? clean($('a[href^="tel:"]').first().text()),
            email: org.email ?? clean($('a[href^="mailto:"]').first().text()),
            kep,
            hours: org.openingHours ?? null,
            map: org.hasMap ?? null,
            geo: org.geo ? { lat: Number(org.geo.latitude), lng: Number(org.geo.longitude) } : null,
        },
        stats,
        news: cards($, "Haberler"),
        events: cards($, "Etkinlikler"),
        ecosystem,
        quickLinks,
        menu,
        social,
    };
}

const data = await scrape();
await addStartTimes(data.events);

// Refuse to overwrite good data with a broken scrape (site layout changed, partial page, ...).
const problems = [];
if (data.stats.length === 0) { problems.push("no stats"); }
if (data.news.length === 0) { problems.push("no news"); }
if (data.events.length === 0) { problems.push("no events"); }
if (data.menu.length === 0) { problems.push("no lunch menu"); }
if (problems.length) {
    console.error(`Scrape looks broken (${problems.join(", ")}); ${OUT} left unchanged.`);
    process.exitCode = 1;
} else {
    await mkdir("data", { recursive: true });
    await writeFile(OUT + ".tmp", JSON.stringify(data, null, 4) + "\n");
    await rename(OUT + ".tmp", OUT);
    console.log(`Wrote ${OUT}: ${data.stats.length} stats, ${data.news.length} news, ${data.events.length} events, ${data.quickLinks.length} quick links, ${data.menu.length} lunch days.`);
}
