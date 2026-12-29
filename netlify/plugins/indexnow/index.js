import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const site = new URL("https://devsintheloop.com");
// IndexNow verifies ownership through this public key file.
const key = "7dfc7a5a2cd629c0efe970746bc45b00";
const keyLocation = new URL(`/${key}.txt`, site).href;
const cacheFile = ".netlify/indexnow-submitted.json";

async function pageHashes(publishDir) {
  const sitemap = await readFile(join(publishDir, "sitemap.xml"), "utf8");
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]));
  if (!urls.length || urls.some((url) => url.origin !== site.origin || !url.pathname.endsWith("/") || url.search || url.hash)) {
    throw new Error("Unexpected URLs in the generated sitemap.");
  }

  return Object.fromEntries(await Promise.all(urls.map(async (url) => {
    const html = await readFile(join(publishDir, url.pathname.slice(1), "index.html"));
    return [url.href, createHash("sha256").update(html).digest("hex")];
  })));
}

async function previousPageHashes(cache) {
  await cache.restore(cacheFile);
  try {
    return JSON.parse(await readFile(cacheFile, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

export async function onSuccess({ constants, utils }) {
  if (constants.IS_LOCAL || process.env.CONTEXT !== "production") return;

  try {
    const current = await pageHashes(constants.PUBLISH_DIR);
    const previous = await previousPageHashes(utils.cache);

    // Include new, updated, and removed URLs since the last accepted submission.
    const urls = [...new Set([...Object.keys(current), ...Object.keys(previous)])]
      .filter((url) => current[url] !== previous[url]);

    if (!urls.length) {
      utils.status.show({ summary: "No changed sitemap pages to announce to IndexNow." });
      return;
    }

    const verification = await fetch(keyLocation, { signal: AbortSignal.timeout(10000) });
    if (!verification.ok || (await verification.text()).trim() !== key) {
      throw new Error("The IndexNow verification file is not available on the live site yet.");
    }

    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: site.hostname, key, keyLocation, urlList: urls }),
      signal: AbortSignal.timeout(15000),
    });
    if (response.status !== 200 && response.status !== 202) {
      throw new Error(`IndexNow returned HTTP ${response.status}.`);
    }

    // Only advance the baseline after IndexNow accepts the URLs.
    await mkdir(dirname(cacheFile), { recursive: true });
    await writeFile(cacheFile, JSON.stringify(current));
    await utils.cache.save(cacheFile);
    utils.status.show({ summary: `Submitted ${urls.length} URL(s) to IndexNow (HTTP ${response.status}).` });
  } catch (error) {
    // The site is already deployed. Keep the previous baseline so the next deploy can retry.
    console.warn(`IndexNow submission failed: ${error.message}`);
    utils.status.show({ summary: "IndexNow submission failed. The next production deploy will retry." });
  }
}
