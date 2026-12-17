// Scrapes basic info from ulutek.com.tr into data/site.json.
// Safe to run repeatedly: the file is only replaced when the scrape looks complete.

import * as cheerio from "cheerio";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";

const BASE = "https://ulutek.com.tr";
const OUT = "data/site.json";
const HIGHLIGHTS = "data/highlights.json";
const AVATARS = "data/social";
const UA = "Mozilla/5.0 (ulutek-hub scraper)";

/**
 * @param {string} path
 * @returns {Promise<cheerio.CheerioAPI>}
 */
async function load(path) {
    const res = await fetch(BASE + path, { headers: { "User-Agent": UA } });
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

// Public profile info that shows without logging in, mostly from each page's meta tags.
const SOCIAL = [
    {
        platform: "Facebook", host: "facebook.com",
        /** @param {cheerio.CheerioAPI} $ */
        parse($) {
            const d = meta($, "og:description");
            const [name, place] = meta($, "og:title").split(" | ").map((s) => s.trim());
            return {
                name,
                bio: d.split(" were here. ")[1] ?? null,
                details: [["location", place]],
                counts: [["Takipçi", count(d, /([\d.,]+[KMB]?) followers/)], ["Check-in", count(d, /([\d.,]+[KMB]?) were here/)]],
            };
        },
    },
    {
        platform: "X", host: "x.com",
        // The page embeds the profile as escaped JSON.
        parse($, html) {
            const raw = html.replace(/\\"/g, '"');
            const pick = (re) => raw.match(re)?.[1] ?? null;
            const joined = pick(/"core":\{"created_at_ms":(\d+)/);
            return {
                name: pick(/"core":\{"created_at_ms":\d+,"name":"([^"]+)"/),
                handle: pick(/"screen_name":"(\w+)"/),
                bio: pick(/"profile_bio":\{"description":"([^"]*)"/) || null,
                verified: raw.includes('"is_blue_verified":true'),
                details: [
                    ["category", pick(/"category":\[\{"name":"([^"]+)"/)?.trim()],
                    ["location", pick(/"location":\{"location":"([^"]+)"/)],
                    ["since", joined && "Katılım: " + new Date(Number(joined)).toLocaleDateString("tr-TR", { month: "long", year: "numeric" })],
                ],
                counts: [
                    ["Takipçi", Number(pick(/"relationship_counts":\{"followers":(\d+)/) ?? NaN)],
                    ["Takip", Number(pick(/"relationship_counts":\{"followers":\d+,"following":(\d+)/) ?? NaN)],
                    ["Gönderi", Number(pick(/"tweet_counts":\{[^}]*"tweets":(\d+)/) ?? NaN)],
                ],
            };
        },
    },
    {
        platform: "Instagram", host: "instagram.com",
        parse($) {
            const d = meta($, "og:description");
            const m = meta($, "og:title").match(/^(.*) \(@([\w.]+)\)/);
            const bio = meta($, "description").match(/on Instagram: "([\s\S]*)"$/)?.[1];
            return {
                name: m?.[1], handle: m?.[2],
                bio: bio ? clean(bio) : null,
                counts: [["Takipçi", count(d, /([\d.,]+[KMB]?) Followers/)], ["Takip", count(d, /([\d.,]+[KMB]?) Following/)], ["Gönderi", count(d, /([\d.,]+[KMB]?) Posts/)]],
            };
        },
    },
    {
        platform: "LinkedIn", host: "linkedin.com",
        parse($) {
            // The description double-escapes its quotes.
            const d = meta($, "og:description").replace(/&quot;/g, '"');
            /** @param {string} id */
            const about = (id) => clean($(`[data-test-id="about-us__${id}"] dd`).text()) || null;
            const founded = about("foundedOn");
            const size = about("size");
            return {
                name: meta($, "og:title").split(" | ")[0].trim(),
                bio: d.match(/LinkedIn\. "([^"]+)"/)?.[1] ?? null,
                details: [
                    ["category", about("industry")],
                    ["location", about("headquarters")],
                    ["since", founded && "Kuruluş: " + founded],
                    ["size", size && size.replace("employees", "çalışan")],
                ],
                counts: [["Takipçi", count(d, /([\d.,]+[KMB]?) followers/)], ["Çalışan", count($("body").text(), /View all ([\d.,]+) employees/)]],
            };
        },
    },
    {
        platform: "YouTube", host: "youtube.com", query: "?hl=en",
        parse($, html) {
            const m = html.match(/"accessibilityLabel":"([\d.,]+[KMB]?) subscribers?, ([\d.,]+) videos?"/);
            return {
                name: meta($, "og:title"),
                handle: html.match(/"vanityChannelUrl":"[^"]*\/@([\w.-]+)"/)?.[1],
                bio: null,
                counts: [["Abone", m ? parseCount(m[1]) : null], ["Video", m ? parseCount(m[2]) : null]],
            };
        },
    },
];

/**
 * @param {cheerio.CheerioAPI} $
 * @param {string} key
 */
function meta($, key) {
    return $(`meta[property="${key}"], meta[name="${key}"]`).first().attr("content")?.trim() ?? "";
}

/**
 * "11,614" -> 11614, "1.2K" -> 1200.
 * @param {string} s
 */
function parseCount(s) {
    const unit = { K: 1e3, M: 1e6, B: 1e9 }[s.at(-1)];
    return unit ? Math.round(parseFloat(s) * unit) : Number(s.replace(/[.,]/g, ""));
}

/**
 * @param {string} text
 * @param {RegExp} re
 */
function count(text, re) {
    const m = text.match(re);
    return m ? parseCount(m[1]) : null;
}

/**
 * Saves the avatar locally: Facebook's and Instagram's image links expire. Only rewrites it when it changed.
 * @param {string} url
 * @param {string} name File name without extension
 */
async function saveAvatar(url, name) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) {
        throw new Error(`avatar: HTTP ${res.status}`);
    }
    const ext = res.headers.get("content-type")?.includes("png") ? "png" : "jpg";
    const file = `${AVATARS}/${name}.${ext}`;
    const bytes = Buffer.from(await res.arrayBuffer());
    const old = await readFile(file).catch(() => null);
    if (!old?.equals(bytes)) {
        await mkdir(AVATARS, { recursive: true });
        await writeFile(file, bytes);
    }
    return file;
}

/**
 * One profile per social account. A failed one keeps its last known version, so a blocked request doesn't empty its tile.
 * @param {string[]} social Profile URLs
 * @param {any[]} previous
 */
async function socialProfiles(social, previous) {
    const profiles = [];
    for (const src of SOCIAL) {
        const url = social.find((u) => new URL(u).hostname.endsWith(src.host));
        if (!url) {
            continue;
        }
        try {
            const res = await fetch(url + (src.query ?? ""), { headers: { "User-Agent": UA, "Accept-Language": "en" } });
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
            }
            const html = await res.text();
            const $ = cheerio.load(html);
            const p = src.parse($, html);
            const image = meta($, "og:image");
            if (!p.name || !image) {
                throw new Error("profile not found");
            }
            profiles.push({
                platform: src.platform,
                url,
                name: p.name,
                handle: p.handle ?? new URL(url).pathname.split("/").filter(Boolean).at(-1),
                bio: p.bio,
                verified: p.verified ?? false,
                details: (p.details ?? []).filter(([, text]) => text).map(([type, text]) => ({ type, text })),
                avatar: await saveAvatar(image, src.platform.toLowerCase()),
                counts: p.counts.filter(([, value]) => Number.isFinite(value)).map(([label, value]) => ({ label, value })),
            });
        } catch (err) {
            console.warn(`${src.platform}: ${err.message}; keeping the last version.`);
            const old = previous.find((p) => p.platform === src.platform);
            if (old) {
                profiles.push(old);
            }
        }
    }
    return profiles;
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
const previous = await readFile(OUT, "utf8").then(JSON.parse, () => ({}));
data.socialProfiles = await socialProfiles(data.social, previous.socialProfiles ?? []);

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
    console.log(`Wrote ${OUT}: ${data.stats.length} stats, ${data.news.length} news, ${data.events.length} events, ${data.quickLinks.length} quick links, ${data.menu.length} lunch days, ${data.socialProfiles.length} social profiles.`);
}
