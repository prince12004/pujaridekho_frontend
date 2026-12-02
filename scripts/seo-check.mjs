#!/usr/bin/env node
// Technical SEO smoke test — no dependencies.
//   node scripts/seo-check.mjs [baseUrl]        (default https://pujaridekho.com)
// Crawls the sitemap plus key routes and checks what Googlebot receives in the
// initial HTML: status, title, description, canonical, robots, H1 count,
// JSON-LD validity, image alt text, "Loading…" placeholders, duplicate
// titles/descriptions, redirects for retired URLs and sitemap hygiene.
// Exits 1 when any error-level issue is found.

const BASE = (process.argv[2] ?? "https://pujaridekho.com").replace(/\/+$/, "");
const UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const KEY_ROUTES = ["/", "/poojas", "/pandits", "/products", "/blog", "/about", "/contact", "/faq", "/seo-pages"];
const REDIRECTS = [
  ["/about-us", "/about"],
  ["/About-Us", "/about"], // uppercase legacy URL: one hop, not via /about-us
  ["/panditji-sector-62-noida", "/pandit-in-sector-62-noida"],
  ["/blogs/read/satyanarayan-pooja-in-noida-extension", "/blog/satyanarayan-pooja-in-noida-extension"],
  ["/blog/grah-pravesh-pooja-in-greater-noida", "/blog/griha-pravesh-pooja-in-greater-noida"],
  ["/products/grah-pravesh-samagri-kit", "/products/griha-pravesh-samagri-kit"],
  ["/poojas/grah-pravesh-puja", "/poojas/griha-pravesh-puja"],
];
const PLACEHOLDERS = [/Loading (products|poojas|pujas|verified pandits|articles)/i, /Loading…<\/p>/];

const issues = [];
// One optimised-image URL per (quality, source host) — enough to catch a setting the image server rejects.
const imageProbes = new Map();
const add = (level, url, msg) => issues.push({ level, url: url.replace(BASE, "") || "/", msg });

async function get(url, redirect = "follow") {
  const res = await fetch(url, { redirect, headers: { "user-agent": UA } });
  return { res, body: redirect === "follow" ? await res.text() : "" };
}

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const meta = (html, re) => (html.match(re)?.[1] ?? "").trim();

async function auditPage(url) {
  let res, body;
  try {
    ({ res, body } = await get(url));
  } catch (e) {
    add("error", url, `fetch failed: ${e.message}`);
    return null;
  }
  if (res.status !== 200) {
    add("error", url, `status ${res.status}`);
    return null;
  }
  const title = decode(meta(body, /<title[^>]*>([^<]*)<\/title>/i));
  const description = decode(meta(body, /<meta name="description" content="([^"]*)"/i));
  const canonical = meta(body, /<link rel="canonical" href="([^"]*)"/i);
  const robots = meta(body, /<meta name="robots" content="([^"]*)"/i);
  const noindex = /noindex/i.test(robots);
  const h1s = (body.match(/<h1[\s>]/gi) ?? []).length;
  if (!title) add("error", url, "missing <title>");
  else if (title.length > 70) add("warn", url, `long title (${title.length} chars)`);
  if (!description) add("error", url, "missing meta description");
  else if (description.length > 170) add("warn", url, `long description (${description.length} chars)`);
  const og = (prop) => decode(meta(body, new RegExp(`<meta property="og:${prop}" content="([^"]*)"`, "i")));
  const tw = (name) => decode(meta(body, new RegExp(`<meta name="twitter:${name}" content="([^"]*)"`, "i")));
  const ogTitle = og("title"), ogUrl = og("url");
  if (!noindex) {
    if (!ogTitle) add("error", url, "missing og:title");
    else if (!/pujaridekho/i.test(ogTitle)) add("warn", url, `og:title has no brand name: "${ogTitle}"`);
    if (!og("description")) add("error", url, "missing og:description");
    if (!og("image")) add("error", url, "missing og:image");
    if (!ogUrl) add("error", url, "missing og:url");
    else if (canonical && ogUrl.replace(/\/$/, "") !== canonical.replace(/\/$/, "")) add("warn", url, `og:url (${ogUrl}) differs from canonical (${canonical})`);
    if (!tw("title")) add("warn", url, "missing twitter:title");
  }
  if (!noindex) {
    if (!canonical) add("error", url, "missing canonical");
    else if (!canonical.startsWith("https://")) add("error", url, `canonical not absolute https: ${canonical}`);
  }
  if (h1s !== 1) add(h1s === 0 ? "error" : "warn", url, `${h1s} <h1> elements`);
  for (const m of body.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(m[1]); } catch { add("error", url, "invalid JSON-LD"); }
  }
  const imgs = [...body.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const noAlt = imgs.filter((t) => !/\balt=/.test(t)).length;
  if (noAlt) add("warn", url, `${noAlt} <img> without alt attribute`);
  for (const p of PLACEHOLDERS) if (p.test(body)) add("error", url, `initial HTML shows a loading placeholder (${p.source})`);
  const links = [...body.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]).filter((h) => !h.startsWith("/_next") && !/\.(png|jpe?g|svg|ico|webp|css|js)$/.test(h));
  for (const m of body.matchAll(/\/_next\/image\?url=([^"\s]+)/g)) {
    const raw = m[0].replace(/&amp;/g, "&");
    const q = raw.match(/[?&]q=(\d+)/)?.[1] ?? "?";
    let host = "local";
    try { host = new URL(decodeURIComponent(raw.match(/url=([^&]+)/)[1]), "http://x").host; } catch {}
    const key = `${q}|${host}`;
    if (!imageProbes.has(key)) imageProbes.set(key, { raw, page: url });
  }
  return { url, title, description, ogTitle, canonical, noindex, links };
}

async function pool(items, n, fn) {
  const out = [];
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

const started = Date.now();
// Sitemap + robots
const robots = await get(`${BASE}/robots.txt`);
if (robots.res.status !== 200) add("error", "/robots.txt", `status ${robots.res.status}`);
else {
  if (!/Sitemap:\s*https:\/\//i.test(robots.body)) add("error", "/robots.txt", "no absolute Sitemap line");
  if (/Disallow:\s*\/_next/i.test(robots.body)) add("error", "/robots.txt", "blocks /_next (CSS/JS needed for rendering)");
}
const sm = await get(`${BASE}/sitemap.xml`);
const smUrls = [...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
if (!smUrls.length) add("error", "/sitemap.xml", "empty or invalid sitemap");
const dupes = smUrls.filter((u, i) => smUrls.indexOf(u) !== i);
if (dupes.length) add("error", "/sitemap.xml", `${dupes.length} duplicate URLs`);
// (Skipped when testing a local build — its sitemap correctly lists production URLs.)
if (!/localhost|127\.0\.0\.1/.test(BASE)) for (const u of smUrls) if (!u.startsWith(BASE + "/") && u !== BASE) add("error", "/sitemap.xml", `URL on another host: ${u}`);

const norm = (u) => u.replace(/\/+$/, "") || BASE;
const targets = [...new Set([...KEY_ROUTES.map((r) => norm(BASE + r)), ...smUrls.map((u) => norm(u.replace(/^https:\/\/(www\.)?pujaridekho\.com/, BASE)))])];
const pages = (await pool(targets, 8, auditPage)).filter(Boolean);

// Sitemap must not list noindex pages
for (const p of pages) if (p.noindex && smUrls.some((u) => u.endsWith(p.url.replace(BASE, "")))) add("error", p.url, "noindex page listed in sitemap");

// Duplicate titles / descriptions among indexable pages
const indexable = pages.filter((p) => !p.noindex);
for (const key of ["title", "description", "ogTitle"]) {
  const seen = new Map();
  for (const p of indexable) if (p[key]) seen.set(p[key], [...(seen.get(p[key]) ?? []), p.url.replace(BASE, "") || "/"]);
  for (const [v, urls] of seen) if (urls.length > 1) add("warn", urls[0], `duplicate ${key} on ${urls.length} pages (${urls.slice(0, 4).join(", ")}): "${v.slice(0, 60)}"`);
}

// Broken internal links (unique targets found on crawled pages)
const linkTargets = [...new Set(pages.flatMap((p) => p.links))].filter((l) => !/^\/(admin|account|api|cart|checkout|booking-checkout|orders|payment)/.test(l));
await pool(linkTargets, 8, async (l) => {
  try {
    const { res } = await get(BASE + l, "manual");
    if (res.status >= 400) add("error", l, `broken internal link (status ${res.status})`);
  } catch { /* network blip */ }
});

// The image optimiser must accept every quality / source host the pages use
for (const [key, { raw, page }] of imageProbes) {
  try {
    const res = await fetch(BASE + raw, { headers: { accept: "image/webp,*/*", "user-agent": UA } });
    if (!res.ok) add("error", page, `optimised image fails (${res.status}) for quality/host ${key}: ${(await res.text()).slice(0, 80)}`);
    else await res.arrayBuffer();
  } catch (e) { add("error", page, `optimised image request failed for ${key}: ${e.message}`); }
}

// Retired URLs must 301 straight to their replacement
for (const [from, to] of REDIRECTS) {
  const { res } = await get(BASE + from, "manual");
  const loc = res.headers.get("location") ?? "";
  if (res.status !== 301 && res.status !== 308) add("error", from, `expected 301, got ${res.status}`);
  else if (!loc.replace(BASE, "").startsWith(to)) add("error", from, `redirects to ${loc}, expected ${to}`);
}

const errors = issues.filter((i) => i.level === "error");
const warns = issues.filter((i) => i.level === "warn");
console.log(`\nSEO check — ${BASE}`);
console.log(`pages: ${pages.length} | sitemap URLs: ${smUrls.length} | internal link targets: ${linkTargets.length} | ${((Date.now() - started) / 1000).toFixed(1)}s`);
console.log(`errors: ${errors.length} | warnings: ${warns.length}\n`);
for (const i of [...errors, ...warns]) console.log(`${i.level === "error" ? "ERROR" : "warn "}  ${i.url}  — ${i.msg}`);
process.exit(errors.length ? 1 : 0);
