// Scrapes basic info from ulutek.com.tr into data/site.json.
// Safe to run repeatedly: the file is only replaced when the scrape looks complete.

import * as cheerio from "cheerio";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const BASE = "https://ulutek.com.tr";
const OUT = "data/site.json";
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
 * Visible text, without the screen-reader-only parts like "(yeni sekmede açılır)".
 * @param {cheerio.Cheerio<any>} el
 */
function text(el) {
    return clean(el.clone().find(".visually-hidden").remove().end().text());
}

/**
 * "2026-12-16T21:00:00Z" -> "17 Aralık 2026 Perşembe" and "00:00", in Turkey's time. The format of the old site, which the page reads.
 * @param {string | undefined} iso
 */
function trDateTime(iso) {
    if (!iso) {
        return { date: null, time: null };
    }
    const d = new Date(iso);
    const tz = { timeZone: "Europe/Istanbul" };
    return {
        date: d.toLocaleDateString("tr-TR", { ...tz, day: "numeric", month: "long", year: "numeric", weekday: "long" }),
        time: d.toLocaleTimeString("tr-TR", { ...tz, hour: "2-digit", minute: "2-digit" }),
    };
}

/**
 * The latest news, from the news list: it has the images, the home page's three only small ones.
 * @param {cheerio.CheerioAPI} $
 */
function news($) {
    return $(".icerik-karti").slice(0, 4).map((_, el) => {
        const card = $(el);
        return {
            title: text(card.find(".icerik-karti__baslik")),
            url: abs(card.find(".icerik-karti__baslik a").attr("href")),
            image: abs(card.find("img").attr("src")),
            date: trDateTime(card.find("time").attr("datetime")).date,
            place: null,
        };
    }).get();
}

/**
 * The home page's events: upcoming and recent ones. Their images come from their own pages (addEventImages).
 * The new site shows no place.
 * @param {cheerio.CheerioAPI} $
 */
function events($) {
    return $(".vitrin-etkinlik").map((_, el) => {
        const card = $(el);
        const { date, time } = trDateTime(card.find("time").attr("datetime"));
        return {
            title: text(card.find("h4")),
            url: abs(card.find("h4 a").attr("href")),
            image: null,
            date,
            // The site shows 00:00 when none was set.
            time: time === "00:00" ? null : time,
            place: null,
        };
    }).get();
}

/**
 * Team and board pages share the same markup. Only the team has digital business cards to link to;
 * the phone numbers on those are left there on purpose.
 * @param {cheerio.CheerioAPI} $
 */
function people($) {
    return $(".kisi-karti").map((_, el) => ({
        name: text($(el).find(".kisi-karti__ad")),
        role: text($(el).find(".kisi-karti__gorev")),
        image: abs($(el).find("img").attr("src")),
        url: abs($(el).find("a.kisi-karti__kartvizit").attr("href")),
    })).get();
}

/**
 * Shareholders, with their share in percent.
 * @param {cheerio.CheerioAPI} $
 */
function partners($) {
    return $(".kurum-karti").map((_, el) => ({
        name: text($(el).find(".icerik-karti__baslik")),
        share: Number($(el).find(".kurum-karti__oran").text().match(/%\s*([\d.,]+)/)?.[1].replace(",", ".") ?? NaN),
        image: abs($(el).find("img").attr("src")),
        url: abs($(el).find(".icerik-karti__baslik a").attr("href")),
    })).get().filter((p) => p.name && Number.isFinite(p.share));
}

/**
 * A text page: its title, then subheadings, paragraphs and list items in order.
 * @param {cheerio.CheerioAPI} $
 */
function textPage($) {
    const types = { h2: "heading", p: "text", li: "item" };
    return {
        title: clean($(".sayfa-basligi h1").text()),
        blocks: $(".icerik-metni").find("h2, p, li").map((_, el) => ({ type: types[el.tagName], text: clean($(el).text()) })).get().filter((b) => b.text),
    };
}

/**
 * Each event's cover image, from its own page. One page at a time; a failed page only loses its image.
 * @param {{ url: string | null, image: string | null }[]} events
 */
async function addEventImages(events) {
    for (const e of events) {
        try {
            const $ = await load(new URL(e.url).pathname);
            e.image = abs($(".detay-kapak img").attr("src"));
        } catch (err) {
            console.warn(`No image for ${e.url}: ${err.message}`);
        }
    }
}

// Public profile info that shows without logging in, mostly from each page's meta tags.
const SOCIAL = [
    {
        platform: "Facebook", host: "facebook.com", render: /Not yet rated|recommend|\(\d+ reviews?\)/,
        /**
         * @param {cheerio.CheerioAPI} $
         * @param {string} html
         * @param {Rendered | null} r Only after JavaScript: following, category, email, reviews, badge.
         */
        parse($, html, r) {
            const d = meta($, "og:description");
            const [name, place] = meta($, "og:title").split(" | ").map((s) => s.trim());
            return {
                name,
                bio: d.split(" were here. ")[1] ?? null,
                verified: r ? /"show_verified_badge_on_profile":true/.test(r.html) : undefined,
                details: [
                    ["category", r?.html.match(/"category_name":"([^"]+)"/)?.[1]],
                    ["location", place],
                    ["email", r?.text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0]],
                ],
                counts: [
                    ["Takipçi", count(d, /([\d.,]+[KMB]?) followers/)],
                    ["Takip", r ? count(r.html, /"text":"([\d.,]+[KMB]?) following"/) : null],
                    ["Check-in", count(d, /([\d.,]+[KMB]?) were here/)],
                    ["Değerlendirme", r ? count(r.text, /\(([\d.,]+) reviews?\)/) : null],
                ],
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
        platform: "Instagram", host: "instagram.com", render: "followers",
        // Rendered counts are fresher than the meta tags; the post count is only in the meta tags.
        parse($, html, r) {
            const d = meta($, "og:description");
            const m = meta($, "og:title").match(/^(.*) \(@([\w.]+)\)/);
            const metaBio = meta($, "description").match(/on Instagram: "([\s\S]*)"$/)?.[1];
            const rendered = r?.html.match(/"biography":("(?:[^"\\]|\\.)*")/)?.[1];
            const bio = rendered ? JSON.parse(rendered) : metaBio;
            return {
                name: m?.[1], handle: m?.[2],
                bio: bio ? clean(bio) : null,
                verified: r ? /"full_name":"[^"]*","is_verified":true/.test(r.html) : undefined,
                counts: [
                    ["Takipçi", (r && count(r.html, /"follower_count":(\d+)/)) ?? count(d, /([\d.,]+[KMB]?) Followers/)],
                    ["Takip", (r && count(r.html, /"following_count":(\d+)/)) ?? count(d, /([\d.,]+[KMB]?) Following/)],
                    ["Gönderi", count(d, /([\d.,]+[KMB]?) Posts/)],
                ],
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
        // The "about" page also has the views and join date, not only the channel page's counts.
        platform: "YouTube", host: "youtube.com", query: "/about?hl=en",
        parse($, html) {
            const m = html.match(/"accessibilityLabel":"([\d.,]+[KMB]?) subscribers?, ([\d.,]+) videos?"/);
            const joined = html.match(/"joinedDateText":\{"content":"Joined ([^"]+)"/)?.[1];
            return {
                name: meta($, "og:title"),
                handle: html.match(/"vanityChannelUrl":"[^"]*\/@([\w.-]+)"/)?.[1],
                bio: null,
                details: [["since", joined && "Katılım: " + new Date(joined).toLocaleDateString("tr-TR", { month: "long", year: "numeric" })]],
                counts: [
                    ["Abone", m ? parseCount(m[1]) : null],
                    ["Video", m ? parseCount(m[2]) : null],
                    ["Görüntülenme", count(html, /"viewCountText":"([\d.,]+[KMB]?) views?"/)],
                ],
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
 * If the download fails, keeps the saved one.
 * @param {string} url
 * @param {string} name File name without extension
 */
async function saveAvatar(url, name) {
    const res = await fetch(url, { headers: { "User-Agent": UA } }).catch(() => null);
    if (!res?.ok) {
        for (const ext of ["jpg", "png"]) {
            const file = `${AVATARS}/${name}.${ext}`;
            if (await readFile(file).then(() => true, () => false)) {
                console.warn(`${name} avatar: ${res ? "HTTP " + res.status : "no answer"}; keeping the saved one.`);
                return file;
            }
        }
        throw new Error(`avatar: ${res ? "HTTP " + res.status : "no answer"}`);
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

/** @typedef {{ html: string, text: string }} Rendered */

/** @type {import("playwright-core").Browser | null | undefined} */
let browser;

/**
 * The page after its JavaScript ran, in the installed Chrome (GitHub's runners have one). Null if that fails.
 * @param {string} url
 * @param {string | RegExp} waitFor Text that shows once the parts we read are there
 * @returns {Promise<Rendered | null>}
 */
async function render(url, waitFor) {
    try {
        browser ??= await chromium.launch({ channel: "chrome", headless: true });
        const page = await browser.newPage({ locale: "en-US" });
        try {
            // Facebook leaves its intro out of every other load, so one more try.
            for (let tries = 2; tries > 0; tries--) {
                await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
                const found = await page.getByText(waitFor).first().waitFor({ timeout: 12000 }).then(() => true, () => false);
                if (found) {
                    break;
                }
            }
            await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
            return { html: await page.content(), text: (await page.innerText("body")).replace(/\s+/g, " ") };
        } finally {
            await page.close();
        }
    } catch (err) {
        browser ??= null;
        console.warn(`Could not render ${url}: ${err.message.split("\n")[0]}; using the plain page.`);
        return null;
    }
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
            // Rendered pages keep their meta tags, so the plain request is only the fallback for them (Instagram refuses it from GitHub).
            const r = src.render ? await render(url, src.render) : null;
            let html = r?.html;
            if (!html) {
                const res = await fetch(url + (src.query ?? ""), { headers: { "User-Agent": UA, "Accept-Language": "en" } });
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }
                html = await res.text();
            }
            const $ = cheerio.load(html);
            const p = src.parse($, html, r);
            const image = meta($, "og:image");
            // Rendered pages sometimes come without some parts; those keep their last known value.
            const last = src.render ? previous.find((o) => o.platform === src.platform) : null;
            p.verified ??= last?.verified;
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
                details: (p.details ?? []).map(([type, text]) => ({ type, text: text || last?.details?.find((d) => d.type === type)?.text })).filter((d) => d.text),
                avatar: await saveAvatar(image, src.platform.toLowerCase()),
                counts: p.counts.map(([label, value]) => ({ label, value: value ?? last?.counts.find((c) => c.label === label)?.value })).filter((c) => Number.isFinite(c.value)),
            });
        } catch (err) {
            console.warn(`${src.platform}: ${err.message}; keeping the last version.`);
            const old = previous.find((p) => p.platform === src.platform);
            if (old) {
                profiles.push(old);
            }
        }
    }
    await browser?.close();
    return profiles;
}

/**
 * @param {any[]} previousMenu Kept while the site has no menu published.
 */
async function scrape(previousMenu) {
    const $ = await load("/tr");
    const $n = await load("/tr/haberler");
    const $c = await load("/tr/iletisim");
    const $m = await load("/tr/yemek-liste");
    const $t = await load("/tr/ekibimiz");
    const $b = await load("/tr/yonetim-kurulu");
    const $p = await load("/tr/ortaklarimiz");
    const about = [];
    for (const path of ["/tr/hakkimizda", "/tr/misyon-ve-vizyon", "/tr/kalite-politikamiz"]) {
        about.push(textPage(await load(path)));
    }

    const org = JSON.parse($('script[type="application/ld+json"]').filter((_, s) => $(s).text().includes('"Organization"')).first().text() || "{}");
    /** @param {string} label e.g. "KEP adresi" */
    const contactCard = (label) => $c(".iletisim-karti").filter((_, el) => clean($c(el).find(".iletisim-karti__etiket").text()) === label).find(".iletisim-karti__deger");

    const stats = $(".sayi-karti").map((_, el) => ({
        label: clean($(el).find(".sayi-karti__etiket").text()),
        value: Number(clean($(el).find(".sayac .visually-hidden").text()).replace(/\./g, "")),
    })).get();

    const ecosystem = $(".ekosistem-karti").map((_, el) => {
        const a = $(el).find(".ekosistem-karti__ad a");
        return { name: text($(el).find(".ekosistem-karti__ad")), url: abs(a.attr("href")) };
    }).get();

    const quickLinks = $(".mobil-menu__bolum").filter((_, el) => clean($(el).find(".mobil-menu__bolum-baslik").text()) === "Hızlı Erişim")
        .find("a").map((_, el) => ({ name: text($(el)), url: abs($(el).attr("href")) })).get();

    // The new site has no menu published yet, and its layout for one is unknown: keep the last one until then.
    const empty = clean($m(".yemek-listesi .bos-durum").text());
    console.warn(`Lunch menu: ${empty ? `"${empty}"` : "published, in a layout scrape.js doesn't know yet"}; keeping the last one.`);
    const menu = previousMenu;

    const social = [...new Set($(".sosyal-medya a").map((_, el) => abs($(el).attr("href"))).get())];

    return {
        scrapedAt: new Date().toISOString(),
        source: BASE + "/tr",
        name: org.alternateName ?? "Ulutek Teknopark",
        description: $('meta[name="description"]').attr("content") ?? "",
        about,
        logo: org.logo ?? null,
        contact: {
            address: text(contactCard("Adres")) || org.address?.streetAddress || null,
            phone: org.telephone ?? clean($('a[href^="tel:"]').first().text()),
            email: org.email ?? clean($('a[href^="mailto:"]').first().text()),
            kep: text(contactCard("KEP adresi")) || null,
            // Not on the new site any more; filled in from the last scrape.
            hours: null,
            map: abs(contactCard("Adres").find("a").attr("href")),
            geo: null,
        },
        stats,
        news: news($n),
        events: events($),
        ecosystem,
        quickLinks,
        menu,
        team: people($t),
        board: people($b),
        partners: partners($p),
        partnersInfo: clean($p(".icerik-metni p").first().text()) || null,
        social,
    };
}

const previous = await readFile(OUT, "utf8").then(JSON.parse, () => ({}));
const data = await scrape(previous.menu ?? []);
await addEventImages(data.events);
data.contact.hours ??= previous.contact?.hours ?? null;
data.contact.geo ??= previous.contact?.geo ?? null;
data.socialProfiles = await socialProfiles(data.social, previous.socialProfiles ?? []);

// Refuse to overwrite good data with a broken scrape (site layout changed, partial page, ...).
const problems = [];
if (data.stats.length === 0) { problems.push("no stats"); }
if (data.news.length === 0) { problems.push("no news"); }
if (data.events.length === 0) { problems.push("no events"); }
if (data.menu.length === 0) { problems.push("no lunch menu"); }
if (data.team.length === 0) { problems.push("no team"); }
if (data.board.length === 0) { problems.push("no board"); }
if (data.partners.length === 0) { problems.push("no partners"); }
if (data.about.some((s) => !s.title || s.blocks.length === 0)) { problems.push("about texts missing"); }
if (problems.length) {
    console.error(`Scrape looks broken (${problems.join(", ")}); ${OUT} left unchanged.`);
    process.exitCode = 1;
} else {
    await mkdir("data", { recursive: true });
    await writeFile(OUT + ".tmp", JSON.stringify(data, null, 4) + "\n");
    await rename(OUT + ".tmp", OUT);
    console.log(`Wrote ${OUT}: ${data.stats.length} stats, ${data.news.length} news, ${data.events.length} events, ${data.quickLinks.length} quick links, ${data.menu.length} lunch days, ${data.team.length} team members, ${data.board.length} board members, ${data.partners.length} partners, ${data.socialProfiles.length} social profiles.`);
}
