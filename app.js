// Renders data/site.json (written by scrape.js) into the dashboard.

const MONTHS = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];
const DAYS = { Mo: "Pzt", Tu: "Sal", We: "Çar", Th: "Per", Fr: "Cum", Sa: "Cmt", Su: "Paz" };

// Lucide icons (ISC licence), inner SVG markup only.
const ICONS = {
    building: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    newspaper: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    trend: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/>',
    github: '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    flask: '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    briefcase: '<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    bus: '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
    megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    verified: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/>',
    pie: '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    row: '<path d="M2 3v18"/><rect width="12" height="18" x="6" y="3" rx="2"/><path d="M22 3v18"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3"/>',
};

// Tooltips and icons (icons/*.png, cropped from the sites' logos) for the ecosystem links, by name. Texts are written by hand: the sites' own meta descriptions are too long, empty or wrong.
const ECOSYSTEM_INFO = {
    "Ulutek Partnerim": { text: "Teknoloji ve Ar-Ge ihtiyaçlarını uygun firmalarla buluşturan platform", icon: "partnerim" },
    "Ulutek Promer": { text: "Hızlı prototipleme merkezi: 3D baskı, CNC, tasarım desteği", icon: "promer" },
    "Butech": { text: "Ulutek'teki yazılım firmalarının kümesi", icon: "butech" },
    "Bursa Uludağ TTO": { text: "Üniversitenin teknoloji transfer ofisi: sanayi iş birliği, patent, girişimcilik", icon: "tto" },
    "Ulukoza": { text: "Erken aşama girişimler için hızlandırma programı, TÜBİTAK BİGG uygulayıcısı", icon: "ulukoza" },
    "Avrupa İşletmeler Ağı": { text: "KOBİ'lere yurt dışında iş ortağı bulma desteği veren Avrupa ağı" },
};

// Loaded on the side, so the page still works if the CDN doesn't.
const tippyLoad = import("https://cdn.jsdelivr.net/npm/tippy.js@6.3.7/+esm").then(({ default: tippy }) => {
    tippy.setDefaultProps({ delay: [400, 0], touch: false });
    return tippy;
}).catch((err) => {
    console.warn("Tooltips unavailable:", err);
    return null;
});

/**
 * @param {Element} target
 * @param {string | Element} content
 * @param {object} [props] Extra Tippy options
 */
async function tooltip(target, content, props = {}) {
    const tippy = await tippyLoad;
    return tippy ? tippy(target, { content, ...props }) : null;
}

/** @param {keyof typeof ICONS} name */
function icon(name) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = ICONS[name];
    return svg;
}

/**
 * @param {string} tag
 * @param {Record<string, string>} [attrs]
 * @param {...(Node | string | null)} children
 */
function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, v);
    }
    node.append(...children.filter((c) => c !== null));
    return node;
}

/**
 * @param {string | Node} content
 * @param {string | null} url
 */
function link(content, url) {
    return url ? el("a", { href: url, target: "_blank", rel: "noopener" }, content) : el("span", {}, content);
}

/**
 * "12 Ocak 2027 Salı" -> Date (local midnight), or null.
 * @param {string | null} s
 */
function parseTrDate(s) {
    const m = s?.toLocaleLowerCase("tr").match(/^(\d{1,2}) (\S+) (\d{4})/);
    const month = m ? MONTHS.indexOf(m[2]) : -1;
    return month < 0 ? null : new Date(Number(m[3]), month, Number(m[1]));
}

/**
 * "Mo 08:00-17:00 Tu 08:00-17:00 ..." -> "Pzt–Cum 08:00–17:00" when the hours are the same every day.
 * @param {string | null} s
 */
function formatHours(s) {
    const parts = [...(s ?? "").matchAll(/(\w\w) (\S+)/g)];
    if (parts.length === 0) {
        return null;
    }
    const same = parts.every((p) => p[2] === parts[0][2]);
    if (same) {
        const first = DAYS[parts[0][1]] ?? parts[0][1];
        const last = DAYS[parts.at(-1)[1]] ?? parts.at(-1)[1];
        return `${first}–${last} ${parts[0][2].replace("-", "–")}`;
    }
    return parts.map((p) => `${DAYS[p[1]] ?? p[1]} ${p[2]}`).join(", ");
}

/** @param {string} label */
function statIcon(label) {
    const l = label.toLocaleLowerCase("tr");
    if (l.includes("kuluçka")) { return "rocket"; }
    if (l.includes("proje")) { return "folder"; }
    if (l.includes("personel")) { return "users"; }
    return "building";
}

/** @param {string} name */
function quickIcon(name) {
    const n = name.toLocaleLowerCase("tr");
    if (n.includes("arge")) { return "flask"; }
    if (n.includes("belge")) { return "file"; }
    if (n.includes("kariyer")) { return "briefcase"; }
    if (n.includes("rezervasyon")) { return "calendar"; }
    if (n.includes("firma")) { return "building"; }
    if (n.includes("yemek")) { return "utensils"; }
    if (n.includes("servis")) { return "bus"; }
    return "external";
}

/**
 * Days from today, as words: "bugün", "yarın", "5 gün sonra".
 * @param {Date} date
 * @param {Date} today
 */
function relative(date, today) {
    const days = Math.round((date.getTime() - today.getTime()) / 86400000);
    if (days === 0) { return "bugün"; }
    if (days === 1) { return "yarın"; }
    return `${days} gün sonra`;
}

/** @param {Date} date */
function formatDate(date) {
    return date.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}

/**
 * Shows the full image on hover.
 * @param {Element} target
 * @param {string} src
 * @param {"left" | "right"} side Where it opens, if it fits
 */
function preview(target, src, side) {
    tooltip(target, el("img", { src, alt: "", loading: "lazy" }), {
        theme: "preview",
        placement: side,
        arrow: false,
        maxWidth: "none",
        aria: { content: null },
        // Above or below if neither side has room; always off the window edges, even if that covers the target.
        popperOptions: { modifiers: [
            { name: "flip", options: { fallbackPlacements: [side === "right" ? "left" : "right", "top", "bottom"], padding: 16 } },
            { name: "preventOverflow", options: { padding: 16, altAxis: true, tether: false } },
        ] },
    });
}

/**
 * Tab buttons that show one panel at a time.
 * @param {{ title: string, panel: HTMLElement }[]} sections
 * @param {() => void} onSwitch
 */
function tabs(sections, onSwitch) {
    const buttons = sections.map((s) => el("button", { type: "button", role: "tab" }, s.title));
    const select = (index) => {
        sections.forEach((s, i) => {
            s.panel.hidden = i !== index;
            buttons[i].setAttribute("aria-selected", String(i === index));
            buttons[i].tabIndex = i === index ? 0 : -1;
        });
        onSwitch();
    };
    buttons.forEach((b, i) => {
        b.addEventListener("click", () => select(i));
        b.addEventListener("keydown", (e) => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (step) {
                const next = (i + step + buttons.length) % buttons.length;
                select(next);
                buttons[next].focus();
            }
        });
        sections[i].panel.setAttribute("role", "tabpanel");
        sections[i].panel.setAttribute("aria-label", sections[i].title);
    });
    select(0);
    return el("div", { class: "tabs", role: "tablist" }, ...buttons);
}

/**
 * Adds an icon to a heading that opens a popup. Esc, the x or a click on the backdrop closes it.
 * @param {Element} heading
 * @param {string} title
 * @param {{ title: string, panel: HTMLElement }[]} sections Shown as tabs if there are several
 */
function infoPopup(heading, title, sections) {
    const close = el("button", { class: "icon-btn", type: "button", "aria-label": "Kapat" }, icon("x"));
    // Focused on open, so the keyboard scrolls it.
    const body = el("div", { class: "body", tabindex: "-1", autofocus: "" }, ...sections.map((s) => s.panel));
    const bar = sections.length > 1 ? tabs(sections, () => { body.scrollTop = 0; }) : null;
    // The inner box fills the dialog, so only clicks on the backdrop hit the dialog itself.
    const dialog = el("dialog", { class: "popup", "aria-label": title }, el("div", {}, el("h2", {}, title), close, bar, body));
    close.addEventListener("click", () => dialog.close());
    // Back to the first tab for the next time.
    dialog.addEventListener("close", () => bar?.firstElementChild.click());
    // Inside the dialog, as it covers everything else.
    tooltip(close, "Kapat", { appendTo: dialog, aria: { content: null } });
    // Must start there too: selecting text and letting go outside shouldn't close it.
    let onBackdrop = false;
    dialog.addEventListener("pointerdown", (e) => { onBackdrop = e.target === dialog; });
    dialog.addEventListener("click", (e) => {
        if (onBackdrop && e.target === dialog) {
            dialog.close();
        }
    });
    document.body.append(dialog);

    const btn = el("button", { class: "info", type: "button", "aria-label": "Bilgi", "aria-haspopup": "dialog" }, icon("info"));
    btn.addEventListener("click", () => {
        // Else closing gives it focus back, which shows its tooltip.
        btn.blur();
        dialog.showModal();
        body.scrollTop = 0;
    });
    tooltip(btn, "Bilgi", { aria: { content: null } });
    // At the end, or before the row's buttons.
    heading.insertBefore(btn, heading.querySelector(".row-nav"));
}

/**
 * The texts about Ulutek, as tabs in one popup.
 * @param {{ title: string, blocks: { type: "heading" | "text" | "item", text: string }[] }[]} sections
 */
function renderAbout(sections) {
    const tags = { heading: "h4", text: "p", item: "li" };
    const content = sections.map((s) => {
        const panel = el("div", {});
        for (const b of s.blocks) {
            const block = el(tags[b.type], {}, b.text);
            if (b.type !== "item") {
                panel.append(block);
            } else if (panel.lastElementChild?.tagName === "UL") {
                panel.lastElementChild.append(block);
            } else {
                panel.append(el("ul", {}, block));
            }
        }
        return { title: s.title, panel };
    });
    if (content.length) {
        infoPopup(document.querySelector(".top h1"), document.getElementById("name").textContent, content);
    }
}

/**
 * Linked thumbnail that shows the full image on hover.
 * @param {string} src
 * @param {string} url
 * @param {"left" | "right"} side Where the full image opens, if it fits
 * @param {string} [className]
 */
function thumb(src, url, side, className = "thumb") {
    const a = link(el("img", { class: className, src, alt: "", loading: "lazy" }), url);
    preview(a, src, side);
    return a;
}

/**
 * @param {HTMLElement} ul
 * @param {{ title: string, url: string, image: string | null, date: string | null, time?: string | null, place: string | null }[]} events
 */
function renderEvents(ul, events) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    // Latest date on top, like the news; undated ones first.
    const sorted = events.map((e) => ({ ...e, d: parseTrDate(e.date) }))
        .sort((a, b) => (b.d?.getTime() ?? Number.MAX_VALUE) - (a.d?.getTime() ?? Number.MAX_VALUE));
    for (const e of sorted) {
        const isPast = e.d !== null && e.d < today;
        const when = [e.d ? formatDate(e.d) : e.date, e.time].filter(Boolean).join(", ");
        const info = [when, e.place].filter(Boolean);
        ul.append(el("li", isPast ? { class: "past" } : {},
            e.image ? thumb(e.image, e.url, "left", "thumb poster") : null,
            el("div", {},
                link(el("span", { class: "title" }, e.title), e.url),
                el("div", { class: "meta" }, el("span", {}, ...info.flatMap((t, i) => i ? [el("span", { class: "dot" }, " · "), t] : [t])), e.d && !isPast ? el("span", { class: "when" }, relative(e.d, today)) : null),
            ),
        ));
    }
}

/**
 * @param {HTMLElement} ul
 * @param {{ title: string, url: string, image: string | null, date: string | null }[]} news
 */
function renderNews(ul, news) {
    for (const n of news) {
        const d = parseTrDate(n.date);
        ul.append(el("li", {},
            n.image ? thumb(n.image, n.url, "right") : null,
            el("div", {},
                link(el("span", { class: "title" }, n.title), n.url),
                el("div", { class: "meta" }, d ? formatDate(d) : n.date ?? ""),
            ),
        ));
    }
}

/**
 * Today's menu, or Monday's on weekends. Stays hidden if there is none (e.g. the data is too old).
 * @param {{ date: string, items: string[] }[]} menu
 */
function renderLunch(menu) {
    const day = new Date();
    const daysToMonday = { 6: 2, 0: 1 }[day.getDay()] ?? 0;
    day.setDate(day.getDate() + daysToMonday);
    const date = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    const items = menu.find((m) => m.date === date)?.items ?? [];
    const card = document.getElementById("lunch");
    if (daysToMonday) {
        card.querySelector("h2").lastChild.textContent = "Pazartesi Menüsü";
    }
    card.querySelector("p").append(...items.flatMap((t, i) => i ? [el("span", { class: "dot" }, " · "), t] : [t]));
    card.hidden = items.length === 0;
}

/**
 * Each person links to their digital business card, or gets a Google search button if they have none.
 * @param {"team" | "board"} id
 * @param {{ name: string, role: string, image: string | null, url: string | null }[]} people
 */
function renderPeople(id, people) {
    for (const p of people) {
        const person = link(el("span", { class: "name" }, p.name), p.url);
        person.append(el("span", { class: "role" }, p.role));
        if (!p.url) {
            // "Ulutek" tells apart people with common names.
            const search = link(icon("search"), "https://www.google.com/search?q=" + encodeURIComponent(p.name + " Ulutek"));
            search.className = "icon-btn";
            search.setAttribute("aria-label", "Google'da ara: " + p.name);
            tooltip(search, "Google'da ara", { aria: { content: null } });
            person.append(search);
        }
        if (p.image) {
            person.prepend(el("img", { src: p.image, alt: "", loading: "lazy" }));
            preview(person, p.image, "right");
        }
        document.getElementById(id).append(el("li", {}, person));
    }
    document.getElementById(id + "-card").hidden = people.length === 0;
}

/**
 * @param {{ name: string, share: number, image: string | null, url: string | null }[]} partners
 * @param {string | null} [info] Opens from an icon next to the heading
 */
function renderPartners(partners, info) {
    const fmt = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 3 });
    for (const p of partners) {
        const partner = link(el("span", { class: "name" }, p.name), p.url);
        partner.append(el("span", { class: "role" }, "Ortaklık payı: %" + fmt.format(p.share)));
        if (p.url) {
            partner.append(el("span", { class: "domain" }, new URL(p.url).hostname.replace(/^www\./, "")));
        }
        if (p.image) {
            partner.prepend(el("img", { src: p.image, alt: "", loading: "lazy" }));
        }
        document.getElementById("partners").append(el("li", {}, partner));
    }
    const card = document.getElementById("partners-card");
    card.hidden = partners.length === 0;
    if (info) {
        infoPopup(card.querySelector("h2"), "Ortaklarımız", [{ title: "Ortaklarımız", panel: el("p", {}, info) }]);
    }
}

const DETAIL_ICONS = { category: "briefcase", location: "pin", since: "calendar", size: "users", email: "mail" };

/**
 * One tile per social account, linking to it.
 * @param {{ platform: string, url: string, name: string, handle: string, bio: string | null, verified?: boolean, details?: { type: string, text: string }[], avatar: string, counts: { label: string, value: number }[] }[]} profiles
 */
function renderProfiles(profiles) {
    const fmt = new Intl.NumberFormat("tr-TR");
    for (const p of profiles) {
        document.getElementById("profiles").append(el("li", {}, el("a", { href: p.url, target: "_blank", rel: "noopener", "data-platform": p.platform.toLowerCase() },
            el("div", { class: "who" },
                el("img", { src: p.avatar, alt: "", loading: "lazy" }),
                el("div", {},
                    el("div", { class: "platform" }, p.platform),
                    el("div", { class: "name" }, p.name, p.verified ? icon("verified") : null),
                    el("div", { class: "handle" }, "@" + p.handle),
                ),
            ),
            p.bio ? el("p", { class: "bio" }, p.bio) : null,
            p.details?.length ? el("ul", { class: "details" }, ...p.details.map((d) => el("li", {}, icon(DETAIL_ICONS[d.type] ?? "globe"), d.text))) : null,
            p.counts.length ? el("div", { class: "counts" }, ...p.counts.map((c) => el("span", {}, el("b", {}, fmt.format(c.value)), " " + c.label))) : null,
        )));
    }
    document.getElementById("social-card").hidden = profiles.length === 0;
}

/** @param {string | Date} date */
function stamp(date) {
    return new Date(date).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });
}

/**
 * The data is only committed when it changed, so ask GitHub when the daily scrape last ran.
 * @param {Element} target
 * @param {string} scrapedAt
 */
async function lastChecked(target, scrapedAt) {
    try {
        const repo = new URL(document.getElementById("repo").getAttribute("href")).pathname;
        const res = await fetch(`https://api.github.com/repos${repo}/actions/workflows/scrape.yml/runs?status=success&per_page=1`);
        const run = res.ok ? (await res.json()).workflow_runs?.[0] : null;
        if (run && new Date(run.updated_at) > new Date(scrapedAt)) {
            tooltip(target, "Kontrol edildi: " + stamp(run.updated_at));
        }
    } catch (err) {
        console.warn("Last check unavailable:", err);
    }
}

/** @param {string} url */
function socialName(url) {
    const host = new URL(url).hostname.replace(/^www\./, "").split(".")[0];
    return { x: "X", linkedin: "LinkedIn", youtube: "YouTube" }[host] ?? host[0].toUpperCase() + host.slice(1);
}

/** @param {any} data */
function render(data) {
    document.getElementById("name").textContent = data.name;
    document.getElementById("description").textContent = data.description;
    renderAbout(data.about ?? []);
    if (data.logo) {
        const logo = /** @type {HTMLImageElement} */ (document.getElementById("logo"));
        logo.src = data.logo;
        logo.hidden = false;
    }

    const updated = document.getElementById("updated");
    updated.textContent = "Güncellendi: " + stamp(data.scrapedAt);
    lastChecked(updated, data.scrapedAt);
    for (const a of document.querySelectorAll(".site-link")) {
        a.setAttribute("href", data.source);
        a.setAttribute("title", new URL(data.source).hostname);
    }

    const fmt = new Intl.NumberFormat("tr-TR");
    for (const s of data.stats) {
        document.getElementById("stats").append(el("div", { class: "stat" },
            icon(statIcon(s.label)),
            el("div", {},
                el("div", { class: "value" }, fmt.format(s.value) + "+"),
                el("div", { class: "label" }, s.label),
            ),
        ));
    }

    renderEvents(document.getElementById("events"), data.events);
    renderNews(document.getElementById("news"), data.news);
    renderLunch(data.menu ?? []);

    renderProfiles(data.socialProfiles ?? []);
    renderPeople("team", data.team ?? []);
    renderPeople("board", data.board ?? []);
    renderPartners(data.partners ?? [], data.partnersInfo);

    const c = data.contact;
    const social = el("span", {}, ...data.social.flatMap((url, i) => [i ? " · " : "", link(socialName(url), url)]));
    const facts = [
        ["pin", c.map ? link(c.address, c.map) : c.address],
        ["phone", link(c.phone, "tel:" + c.phone.replace(/\s/g, ""))],
        ["mail", link(c.email, "mailto:" + c.email)],
        ["shield", c.kep ? "KEP: " + c.kep : null],
        ["clock", formatHours(c.hours)],
        ["globe", social],
    ];
    for (const [name, value] of facts) {
        if (value) {
            document.getElementById("contact").append(el("li", {}, icon(name), el("div", {}, value)));
        }
    }

    for (const q of data.quickLinks) {
        const li = el("li", {}, link(q.name, q.url));
        li.firstElementChild.prepend(icon(quickIcon(q.name)));
        document.getElementById("quick").append(li);
    }
    for (const e of data.ecosystem) {
        const item = link(e.name, e.url);
        document.getElementById("ecosystem").append(el("li", {}, item));
        const info = ECOSYSTEM_INFO[e.name];
        if (info?.icon) {
            item.prepend(el("img", { src: `icons/${info.icon}.png`, alt: "" }));
        }
        if (info) {
            tooltip(item, info.text);
        }
    }
}

/**
 * Scrolls smoothly to put `target` at the top, or as near as the page allows.
 * With `last`, centres `target` to `last` vertically instead, if it fits.
 * If the page just got shorter, body's min-height must hold the old height, or the browser jumps; released here at the end.
 * @param {Element} target
 * @param {Element} [last]
 */
function scrollToShow(target, last) {
    const { body, documentElement: root } = document;
    // From the content, as the page's own height may be held.
    const bottom = document.querySelector("main").getBoundingClientRect().bottom + scrollY + parseFloat(getComputedStyle(body).paddingBottom);
    const max = bottom - root.clientHeight;
    const { top: from } = target.getBoundingClientRect();
    const free = last ? root.clientHeight - (last.getBoundingClientRect().bottom - from) : 0;
    const top = Math.max(0, Math.min(from + scrollY - Math.max(16, free / 2), max));
    const release = () => { body.style.minHeight = ""; };
    if (Math.abs(top - scrollY) < 1) {
        release();
        return;
    }
    addEventListener("scrollend", release, { once: true });
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTo({ top, behavior: calm ? "instant" : "smooth" });
}

/**
 * One card per section; small ones share a row.
 * @param {{ title: string, icon: keyof typeof ICONS, groups: { name: string, items: { value: string, label: string }[] }[] }[]} sections
 */
function renderHighlights(sections) {
    const cards = sections.map((s) => el("section", { class: s.groups.length > 2 ? "card wide" : "card" },
        el("h2", {}, icon(s.icon), s.title),
        el("div", { class: "highlights" }, ...s.groups.map((g) => el("div", {},
            el("h3", {}, g.name),
            el("ul", {}, ...g.items.map((i) => el("li", {}, el("b", {}, i.value), " " + i.label))),
        ))),
    ));

    const toggle = /** @type {HTMLButtonElement} */ (document.getElementById("stats-toggle"));
    /** @param {boolean} open */
    const setOpen = (open) => {
        toggle.setAttribute("aria-expanded", String(open));
        for (const card of cards) {
            card.hidden = !open;
        }
    };
    setOpen(localStorage.getItem("statsOpen") === "true");
    toggle.addEventListener("click", () => {
        const open = toggle.getAttribute("aria-expanded") !== "true";
        document.body.style.minHeight = open ? "" : document.body.offsetHeight + "px";
        setOpen(open);
        if (open) {
            scrollToShow(cards[0], cards.at(-1));
        } else {
            scrollToShow(toggle);
        }
        localStorage.setItem("statsOpen", String(open));
    });
    toggle.disabled = false;
    // Before the social media section, which ends the page.
    document.getElementById("social-hr").before(...cards);
}

/**
 * Row or grid. The row scrolls with previous/next buttons in the heading, and by dragging with the mouse (touch does it natively).
 * @param {HTMLElement} row Follows the card's heading
 */
function setupRow(row) {
    const [prev, next] = [["Önceki", -1], ["Sonraki", 1]].map(([label, dir]) => {
        const btn = el("button", { class: "icon-btn " + (dir < 0 ? "prev" : "next"), type: "button", "aria-label": label }, icon("chevron"));
        btn.addEventListener("click", () => row.scrollBy({ left: dir * row.clientWidth * 0.8, behavior: "smooth" }));
        return btn;
    });
    const update = () => {
        prev.disabled = row.scrollLeft < 2;
        next.disabled = row.scrollLeft + row.clientWidth > row.scrollWidth - 2;
    };
    row.addEventListener("scroll", update, { passive: true });
    new ResizeObserver(update).observe(row);

    // Shows the view you'd switch to, like the theme button.
    const viewBtn = el("button", { class: "icon-btn", type: "button" });
    const viewTip = tooltip(viewBtn, "", { hideOnClick: false, aria: { content: null } });
    const setGrid = (/** @type {boolean} */ grid) => {
        row.classList.toggle("as-grid", grid);
        const label = grid ? "Tek sıra" : "Izgara";
        viewBtn.replaceChildren(icon(grid ? "row" : "grid"));
        viewBtn.setAttribute("aria-label", label);
        viewTip.then((tip) => tip?.setContent(label));
        update();
    };
    viewBtn.addEventListener("click", () => {
        const grid = !row.classList.contains("as-grid");
        setGrid(grid);
        localStorage.setItem(row.id + "Grid", String(grid));
    });
    row.previousElementSibling.append(el("span", { class: "row-nav" }, prev, next, viewBtn));
    setGrid(localStorage.getItem(row.id + "Grid") === "true");

    /** @type {{ x: number, left: number, moved: boolean, lastX: number, lastTime: number, speed: number } | null} */
    let drag = null;
    let justDragged = false;
    row.addEventListener("dragstart", (e) => e.preventDefault());
    row.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button === 0 && !row.classList.contains("as-grid")) {
            drag = { x: e.clientX, left: row.scrollLeft, moved: false, lastX: e.clientX, lastTime: e.timeStamp, speed: 0 };
        }
    });
    row.addEventListener("pointermove", (e) => {
        if (!drag) {
            return;
        }
        if (!(e.buttons & 1)) { // Released outside the row, before it counted as a drag.
            drag = null;
            return;
        }
        if (!drag.moved) {
            if (Math.abs(e.clientX - drag.x) < 6) {
                return;
            }
            drag.moved = true;
            row.setPointerCapture(e.pointerId);
            row.style.scrollSnapType = "none";
        }
        row.scrollTo({ left: drag.left + drag.x - e.clientX, behavior: "instant" });
        drag.speed = (drag.lastX - e.clientX) / Math.max(1, e.timeStamp - drag.lastTime);
        drag.lastX = e.clientX;
        drag.lastTime = e.timeStamp;
    });
    const endDrag = (e) => {
        if (drag?.moved) {
            justDragged = true;
            setTimeout(() => { justDragged = false; });
            // Glide on to the nearest item, further after a flick.
            const aim = row.scrollLeft + (e.timeStamp - drag.lastTime < 60 ? drag.speed * 200 : 0);
            const stops = [...row.children].map((a) => Math.min(a.offsetLeft - row.firstElementChild.offsetLeft, row.scrollWidth - row.clientWidth));
            const left = stops.reduce((best, s) => Math.abs(s - aim) < Math.abs(best - aim) ? s : best);
            const snapAgain = () => { row.style.scrollSnapType = ""; };
            if (Math.abs(left - row.scrollLeft) < 1) {
                snapAgain();
            } else {
                row.addEventListener("scrollend", snapAgain, { once: true });
                row.scrollTo({ left, behavior: "smooth" });
            }
        }
        drag = null;
    };
    row.addEventListener("pointerup", endDrag);
    row.addEventListener("pointercancel", endDrag);
    // A drag shouldn't open the item it ends on.
    row.addEventListener("click", (e) => {
        if (justDragged) {
            e.preventDefault();
            e.stopImmediatePropagation();
        }
    }, { capture: true });
}

for (const h of document.querySelectorAll("[data-icon]")) {
    h.prepend(icon(/** @type {keyof typeof ICONS} */ (h.getAttribute("data-icon"))));
}

document.getElementById("stats-toggle").append(icon("chevron"));
for (const row of document.querySelectorAll(".scroll-row")) {
    setupRow(/** @type {HTMLElement} */ (row));
}

tooltip(document.getElementById("repo"), "GitHub repo", { aria: { content: null } });

// Theme toggle: index.html already applied the saved/system theme; this flips and remembers it.
const themeBtn = document.getElementById("theme");
for (const name of /** @type {const} */ (["sun", "moon"])) {
    const svg = icon(name);
    svg.classList.add(name);
    themeBtn.append(svg);
}

/** Colours the installed app's title bar like the page. */
function syncThemeColor() {
    document.querySelector('meta[name="theme-color"]').setAttribute("content", getComputedStyle(document.body).backgroundColor);
}
syncThemeColor();

/** Names the theme you'd switch to, like the icon. */
function themeLabel() {
    return document.documentElement.dataset.theme === "dark" ? "Açık tema" : "Koyu tema";
}
themeBtn.setAttribute("aria-label", themeLabel());

const themeTip = tooltip(themeBtn, themeLabel(), { hideOnClick: false, aria: { content: null } });

themeBtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    syncThemeColor();
    themeBtn.setAttribute("aria-label", themeLabel());
    themeTip.then((tip) => tip?.setContent(themeLabel()));
});

// Full-screen photos. Without it, they open in a new tab.
const PHOTOSWIPE = "https://cdn.jsdelivr.net/npm/photoswipe@5.4.4/dist/";
import(PHOTOSWIPE + "photoswipe-lightbox.esm.min.js").then(({ default: Lightbox }) => {
    const lightbox = new Lightbox({
        gallery: "#gallery",
        children: "a",
        pswpModule: () => import(PHOTOSWIPE + "photoswipe.esm.min.js"),
        bgOpacity: 0.85,
        wheelToZoom: true,
        paddingFn: (viewport) => ({ top: 56, bottom: 48, left: viewport.x > 700 ? 72 : 12, right: viewport.x > 700 ? 72 : 12 }),
        closeTitle: "Kapat",
        zoomTitle: "Yakınlaştır",
        arrowPrevTitle: "Önceki",
        arrowNextTitle: "Sonraki",
        errorMsg: "Fotoğraf yüklenemedi",
    });
    // Where the photo is from, below it: the site (data-source) and the image there (data-original).
    lightbox.on("uiRegister", () => lightbox.pswp.ui.registerElement({
        name: "source",
        appendTo: "root",
        onInit: (box, pswp) => {
            /** @type {Promise<any> | undefined} */
            let note;
            const closeNote = () => note?.then((tip) => tip?.destroy());
            pswp.on("close", closeNote);
            pswp.on("change", () => {
                closeNote();
                const { source, original, originalNote } = pswp.currSlide.data.element.dataset;
                const image = link("Orijinal görsel", original);
                box.replaceChildren(
                    ...(source ? ["Kaynak: ", link(new URL(source).hostname.replace(/^www\./, ""), source)] : []),
                    ...(source && original ? [" · "] : []),
                    ...(original ? [image] : []),
                );
                note = originalNote ? tooltip(image, originalNote, { appendTo: () => pswp.element }) : undefined;
            });
        },
    }));
    // Keeps the current photo's thumbnail in view, as closing shrinks the photo into it.
    lightbox.on("change", () => lightbox.pswp.currSlide.data.element.scrollIntoView({ behavior: "instant", block: "nearest", inline: "nearest" }));
    // It needs the photo's size up front; the thumbnail is the same file.
    lightbox.addFilter("domItemData", (item, a) => {
        const img = a.querySelector("img");
        return { ...item, width: img.naturalWidth || 1500, height: img.naturalHeight || 1000, thumbCropped: true };
    });
    // Opened before the thumbnail had loaded: correct the guess.
    lightbox.on("loadComplete", ({ content, slide }) => {
        const { naturalWidth: w, naturalHeight: h } = content.element;
        if (w && (w !== content.width || h !== content.height)) {
            Object.assign(content, { width: w, height: h });
            Object.assign(slide, { width: w, height: h });
            slide.resize();
        }
    });
    lightbox.init();
}).catch((err) => console.warn("Photo viewer unavailable:", err));

try {
    const res = await fetch("data/site.json", { cache: "no-cache" });
    render(await res.json());
} catch (err) {
    document.querySelector("main").prepend(el("p", { class: "card wide" }, "Veri yüklenemedi: " + err.message));
}

// Extra: without it, the page just lacks these cards.
try {
    const res = await fetch("data/highlights.json", { cache: "no-cache" });
    renderHighlights((await res.json()).sections);
} catch (err) {
    console.warn("Highlights unavailable:", err);
}
