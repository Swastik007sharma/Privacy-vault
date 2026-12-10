import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const publicDir = resolve(rootDir, "public");

const DEFAULT_HOST = "local-vault.kitsaws.me";
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const KEY_PATTERN = /^[a-zA-Z0-9-]{8,128}$/;

function parseArgs(argv) {
  const options = {
    key: process.env.INDEXNOW_KEY?.trim() || "",
    host: process.env.INDEXNOW_HOST?.trim() || DEFAULT_HOST,
    sitemapUrl: "",
    dryRun: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--key" && argv[i + 1]) {
      options.key = argv[++i].trim();
    } else if (arg.startsWith("--key=")) {
      options.key = arg.slice("--key=".length).trim();
    } else if (arg === "--host" && argv[i + 1]) {
      options.host = argv[++i].trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    } else if (arg.startsWith("--host=")) {
      options.host = arg.slice("--host=".length).trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    } else if (arg === "--sitemap" && argv[i + 1]) {
      options.sitemapUrl = argv[++i].trim();
    } else if (arg.startsWith("--sitemap=")) {
      options.sitemapUrl = arg.slice("--sitemap=".length).trim();
    }
  }

  if (!options.sitemapUrl) {
    options.sitemapUrl = `https://${options.host}/sitemap.xml`;
  }

  return options;
}

function resolveIndexNowKey(explicitKey) {
  if (explicitKey) {
    if (!KEY_PATTERN.test(explicitKey)) {
      throw new Error("Provided IndexNow key does not match allowed [a-zA-Z0-9-] format.");
    }
    const expectedFile = resolve(publicDir, `${explicitKey}.txt`);
    if (!existsSync(expectedFile)) {
      console.warn(
        `[indexnow] Warning: public/${explicitKey}.txt was not found locally.`
      );
    }
    return explicitKey;
  }

  if (!existsSync(publicDir)) {
    throw new Error("public/ directory does not exist.");
  }

  const candidates = readdirSync(publicDir).filter((fileName) => {
    if (!fileName.endsWith(".txt")) return false;
    if (/^robots\.txt$/i.test(fileName)) return false;
    const stem = basename(fileName, ".txt");
    return KEY_PATTERN.test(stem);
  });

  const matchedKeys = [];
  for (const fileName of candidates) {
    const stem = basename(fileName, ".txt");
    const contents = readFileSync(resolve(publicDir, fileName), "utf8").trim();
    if (contents === stem) {
      matchedKeys.push(contents);
    }
  }

  if (matchedKeys.length === 0) {
    throw new Error(
      "Could not auto-detect a valid <key>.txt IndexNow verification file in public/."
    );
  }
  if (matchedKeys.length > 1) {
    throw new Error(
      `Multiple IndexNow key files detected in public/: ${matchedKeys.join(", ")}. Pass --key <key> explicitly.`
    );
  }

  return matchedKeys[0];
}

function extractLocUrls(xml, expectedHost) {
  const urls = new Set();
  const matches = xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi);

  for (const match of matches) {
    const rawUrl = match[1]
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .trim();

    if (!rawUrl) continue;

    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      console.warn(`[indexnow] Skipping malformed URL in sitemap: ${rawUrl}`);
      continue;
    }

    if (parsed.hostname !== expectedHost) {
      throw new Error(
        `Sitemap URL host mismatch: expected "${expectedHost}", found "${parsed.hostname}" (${rawUrl}).`
      );
    }

    urls.add(parsed.toString());
  }

  return Array.from(urls);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const key = resolveIndexNowKey(options.key);
  const keyLocation = `https://${options.host}/${key}.txt`;

  console.log(`[indexnow] Using key file: public/${key}.txt`);
  console.log(`[indexnow] Fetching sitemap: ${options.sitemapUrl}`);

  const sitemapRes = await fetch(options.sitemapUrl, {
    headers: { Accept: "application/xml, text/xml" },
  });
  if (!sitemapRes.ok) {
    throw new Error(
      `Failed to fetch sitemap ${options.sitemapUrl} (HTTP ${sitemapRes.status} ${sitemapRes.statusText}).`
    );
  }

  const sitemapXml = await sitemapRes.text();
  const urlList = extractLocUrls(sitemapXml, options.host);

  if (urlList.length === 0) {
    throw new Error(`No <loc> URLs found in ${options.sitemapUrl}.`);
  }

  const payload = {
    host: options.host,
    key,
    keyLocation,
    urlList,
  };

  console.log(
    `[indexnow] Prepared ${urlList.length} unique URL(s) for host ${options.host}.`
  );

  if (options.dryRun) {
    console.log("[indexnow] Dry run complete. Sample payload:");
    console.log(
      JSON.stringify(
        {
          ...payload,
          urlList: urlList.slice(0, 5),
          totalUrls: urlList.length,
        },
        null,
        2
      )
    );
    return;
  }

  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
    body: JSON.stringify(payload),
  });

  const bodyText = await response.text();
  if (!response.ok) {
    throw new Error(
      `IndexNow submission failed (HTTP ${response.status} ${response.statusText}): ${bodyText || "No response body"}`
    );
  }

  console.log(
    `[indexnow] Submitted ${urlList.length} URL(s) -> HTTP ${response.status} ${response.statusText || "OK"} (queued for Bing, Yandex, Naver, Seznam, Yep).`
  );
  if (bodyText.trim()) {
    console.log(`[indexnow] Response: ${bodyText.trim()}`);
  }
}

main().catch((err) => {
  console.error(`[indexnow] Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
