#!/usr/bin/env node
/**
 * Submit animalsize.com URLs to IndexNow (https://api.indexnow.org/indexnow).
 *
 * Usage:
 *   node tools/submit_indexnow.js                # submits all URLs in sitemap.xml
 *   node tools/submit_indexnow.js /posters/ ...  # submits specific paths or full URLs
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const site = JSON.parse(fs.readFileSync(path.join(ROOT, "content/site.json"), "utf8"));
const domain = site.domain.replace(/\/$/, "");
const host = new URL(domain).host;
const key = site.indexNowKey;

if (!key) {
  console.error("Missing indexNowKey in content/site.json");
  process.exit(1);
}

const keyLocation = `${domain}/${key}.txt`;

function getUrls() {
  const args = process.argv.slice(2);
  if (args.length) {
    return args.map((u) => (u.startsWith("http") ? u : `${domain}${u.startsWith("/") ? u : "/" + u}`));
  }
  const xml = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
}

async function main() {
  const urlList = getUrls();
  if (!urlList.length) {
    console.error("No URLs to submit.");
    process.exit(1);
  }

  // Verify key file is live before submitting
  const keyRes = await fetch(keyLocation);
  const keyText = (await keyRes.text()).trim();
  if (!keyRes.ok || keyText !== key) {
    console.error(`Key verification failed at ${keyLocation}: HTTP ${keyRes.status} (body="${keyText.slice(0, 60)}")`);
    process.exit(1);
  }

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation, urlList })
  });
  const body = await res.text();
  console.log(`IndexNow response: HTTP ${res.status} (${urlList.length} URLs submitted)${body ? "\n" + body : ""}`);
  if (!res.ok) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
