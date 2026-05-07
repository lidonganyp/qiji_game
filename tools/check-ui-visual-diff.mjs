import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { PNG } from "pngjs";

const args = parseArgs(process.argv.slice(2));

if (args.help) {
  printHelp();
  process.exit(0);
}

const screen = stringOption("screen", process.env.UI_SCREEN, "home");
const viewportWidth = numberOption("width", process.env.UI_VISUAL_DIFF_WIDTH, 390);
const viewportHeight = numberOption("height", process.env.UI_VISUAL_DIFF_HEIGHT, 844);
const deviceScaleFactor = numberOption("deviceScaleFactor", process.env.UI_VISUAL_DIFF_DSF, 1);
const pixelThreshold = numberOption("pixelThreshold", process.env.PIXEL_THRESHOLD, 48);
const maxDiffRatio = numberOption("maxDiffRatio", process.env.MAX_DIFF_RATIO, 0.12);
const minVariedPixels = numberOption("minVariedPixels", process.env.MIN_VARIED_PIXELS, 1_000);
const captureTimeoutMs = numberOption("captureTimeoutMs", process.env.CAPTURE_TIMEOUT_MS, 30_000);
const outDir = resolve(
  stringOption("outDir", process.env.UI_VISUAL_DIFF_OUT_DIR, "tmp/ui-visual-diff"),
);
const runtimeRoot = resolve(
  stringOption("runtimeRoot", process.env.RUNTIME_ROOT, "client/build/web-desktop-debug"),
);
const runtimeUrl = stringOption(
  "runtimeUrl",
  process.env.RUNTIME_URL,
  "http://127.0.0.1:4173/index.html",
);
const runtimeCaptureUrl = withRuntimeScreen(runtimeUrl, screen);
const prototypePath = resolve(
  stringOption(
    "prototypePath",
    process.env.PROTOTYPE_PATH,
    "docs/prototypes/high-fidelity/index.html",
  ),
);
const failOnDiff = booleanOption("failOnDiff", process.env.VISUAL_DIFF_FAIL === "1");
const slug = screen.replace(/[^a-z0-9_-]+/gi, "-").toLowerCase();
const prototypeShot = join(outDir, `prototype-${slug}.png`);
const runtimeShot = join(outDir, `runtime-${slug}.png`);
const diffShot = join(outDir, `diff-${slug}.png`);
const reportPath = join(outDir, `report-${slug}.json`);

let browser;
let ownedServer;

try {
  if (screen !== "home") {
    console.warn(
      `[ui-visual-diff] screen=${screen}; runtime navigation is URL-driven, so ensure RUNTIME_URL opens the same screen.`,
    );
  }

  await mkdir(outDir, { recursive: true });
  ownedServer = await ensureRuntimeUrl(runtimeUrl);

  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: viewportWidth, height: viewportHeight },
    deviceScaleFactor,
    hasTouch: true,
    isMobile: true,
    colorScheme: "dark",
  });

  const prototypePage = await context.newPage();
  await capturePrototype(prototypePage);

  const runtimePage = await context.newPage();
  await captureRuntime(runtimePage);

  await context.close();

  const diff = await compareImages(prototypeShot, runtimeShot, diffShot, pixelThreshold);
  const report = {
    screen,
    viewport: { width: viewportWidth, height: viewportHeight, deviceScaleFactor },
    runtimeUrl: runtimeCaptureUrl,
    prototypePath,
    thresholds: { pixelThreshold, maxDiffRatio, failOnDiff },
    images: {
      prototype: relativePath(prototypeShot),
      runtime: relativePath(runtimeShot),
      diff: relativePath(diffShot),
    },
    result: diff,
  };
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  const percent = (diff.diffRatio * 100).toFixed(2);
  const sizeNote = diff.sizeMismatch ? " size-mismatch=true" : "";
  console.log(
    `[ui-visual-diff] screen=${screen} changed=${diff.changedPixels}/${diff.comparedPixels} (${percent}%)${sizeNote}`,
  );
  console.log(`[ui-visual-diff] prototype: ${relativePath(prototypeShot)}`);
  console.log(`[ui-visual-diff] runtime:   ${relativePath(runtimeShot)}`);
  console.log(`[ui-visual-diff] diff:      ${relativePath(diffShot)}`);
  console.log(`[ui-visual-diff] report:    ${relativePath(reportPath)}`);

  if (failOnDiff && diff.diffRatio > maxDiffRatio) {
    console.error(
      `[ui-visual-diff] diff ratio ${percent}% exceeds max ${(maxDiffRatio * 100).toFixed(2)}%`,
    );
    process.exitCode = 1;
  }
} finally {
  if (browser) await browser.close().catch(() => undefined);
  if (ownedServer) ownedServer.kill("SIGTERM");
}

async function capturePrototype(page) {
  const prototypeUrl = `${pathToFileURL(prototypePath).toString()}#${encodeURIComponent(screen)}`;
  await page.goto(prototypeUrl, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#phoneScreen .screen", { timeout: 10_000 });
  await waitForImages(page);
  const locator = page.locator("#phoneScreen");
  const capture = await captureStable(locator, minVariedPixels, captureTimeoutMs);
  await writeFile(prototypeShot, capture.buffer);
}

async function captureRuntime(page) {
  await page.goto(runtimeCaptureUrl, { waitUntil: "domcontentloaded", timeout: 45_000 });
  const locator = page.locator("#GameCanvas");
  await locator.waitFor({ state: "visible", timeout: 30_000 });
  await waitForRuntimeReady(page, captureTimeoutMs);
  await navigateRuntimeToScreen(page, screen, captureTimeoutMs);
  await waitForRuntimeScreen(page, screen, captureTimeoutMs);
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => undefined);
  const capture = await captureStable(locator, minVariedPixels, captureTimeoutMs);
  await writeFile(runtimeShot, capture.buffer);
}

async function waitForRuntimeReady(page, timeoutMs) {
  await page.waitForFunction(
    () => typeof globalThis.__qijiMobileRuntime?.screen === "string",
    undefined,
    { timeout: timeoutMs },
  );
}

async function navigateRuntimeToScreen(page, expectedScreen, timeoutMs) {
  if ((await currentRuntimeScreen(page)) === expectedScreen) return;

  if (expectedScreen !== "home") {
    throw new Error(
      `[ui-visual-diff] runtime opened ${await currentRuntimeScreen(page)}, expected ${expectedScreen}`,
    );
  }

  const visited = [];
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const current = await currentRuntimeScreen(page);
    if (current === expectedScreen) return;
    visited.push(current);
    await tapRuntimeDesign(page, 68, -486);
    await page.waitForTimeout(350);
  }

  throw new Error(
    `[ui-visual-diff] timed out navigating runtime to ${expectedScreen}; visited ${visited.join(" -> ")}`,
  );
}

async function waitForRuntimeScreen(page, expectedScreen, timeoutMs) {
  await page.waitForFunction(
    (screenName) => globalThis.__qijiMobileRuntime?.screen === screenName,
    expectedScreen,
    { timeout: timeoutMs },
  );
}

async function currentRuntimeScreen(page) {
  return page.evaluate(() => globalThis.__qijiMobileRuntime?.screen ?? "missing");
}

async function tapRuntimeDesign(page, designX, designY) {
  const point = await page.locator("#GameCanvas").evaluate(
    (node, position) => {
      const rect = node.getBoundingClientRect();
      const scale = rect.width / 720;
      return {
        x: rect.left + rect.width / 2 + position.x * scale,
        y: rect.top + rect.height / 2 - position.y * scale,
      };
    },
    { x: designX, y: designY },
  );
  await page.touchscreen.tap(point.x, point.y);
}

async function captureStable(locator, minPixels, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let last = { buffer: Buffer.alloc(0), variedPixels: 0 };

  while (Date.now() < deadline) {
    const buffer = await locator.screenshot();
    const variedPixels = countVariedPixels(buffer);
    last = { buffer, variedPixels };
    if (variedPixels >= minPixels) return last;
    await locator.page().waitForTimeout(500);
  }

  console.warn(
    `[ui-visual-diff] captured image has only ${last.variedPixels} varied pixels; output may be blank or still loading.`,
  );
  return last;
}

async function compareImages(expectedPath, actualPath, outputPath, threshold) {
  const expected = PNG.sync.read(await readPngBuffer(expectedPath));
  const actual = PNG.sync.read(await readPngBuffer(actualPath));
  const width = Math.min(expected.width, actual.width);
  const height = Math.min(expected.height, actual.height);
  const diff = new PNG({ width, height });
  let changedPixels = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const expectedIndex = (expected.width * y + x) << 2;
      const actualIndex = (actual.width * y + x) << 2;
      const diffIndex = (width * y + x) << 2;
      const expectedAlpha = expected.data[expectedIndex + 3];
      const actualAlpha = actual.data[actualIndex + 3];
      const transparent = expectedAlpha < 16 && actualAlpha < 16;
      const delta = transparent
        ? 0
        : Math.abs(expected.data[expectedIndex] - actual.data[actualIndex]) +
          Math.abs(expected.data[expectedIndex + 1] - actual.data[actualIndex + 1]) +
          Math.abs(expected.data[expectedIndex + 2] - actual.data[actualIndex + 2]);

      if (delta > threshold) {
        changedPixels += 1;
        diff.data[diffIndex] = 255;
        diff.data[diffIndex + 1] = 48;
        diff.data[diffIndex + 2] = 64;
        diff.data[diffIndex + 3] = 255;
      } else {
        const gray = Math.round(
          (expected.data[expectedIndex] +
            expected.data[expectedIndex + 1] +
            expected.data[expectedIndex + 2]) /
            12,
        );
        diff.data[diffIndex] = gray;
        diff.data[diffIndex + 1] = gray;
        diff.data[diffIndex + 2] = gray;
        diff.data[diffIndex + 3] = 255;
      }
    }
  }

  await writeFile(outputPath, PNG.sync.write(diff));
  const comparedPixels = width * height;
  return {
    expectedSize: { width: expected.width, height: expected.height },
    actualSize: { width: actual.width, height: actual.height },
    comparedSize: { width, height },
    sizeMismatch: expected.width !== actual.width || expected.height !== actual.height,
    changedPixels,
    comparedPixels,
    diffRatio: comparedPixels === 0 ? 0 : changedPixels / comparedPixels,
  };
}

async function ensureRuntimeUrl(url) {
  if (await canFetch(url)) return undefined;

  const parsed = new URL(url);
  const localHost = parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost";
  if (!localHost) {
    throw new Error(`[ui-visual-diff] RUNTIME_URL is not reachable: ${url}`);
  }

  if (!existsSync(runtimeRoot)) {
    throw new Error(`[ui-visual-diff] missing runtime build directory: ${runtimeRoot}`);
  }

  const port = parsed.port || (parsed.protocol === "https:" ? "443" : "80");
  const serveScript = resolve("tools/serve-static.mjs");
  const server = spawn(process.execPath, [serveScript, runtimeRoot, port], {
    cwd: process.cwd(),
    stdio: ["ignore", "pipe", "pipe"],
  });

  let output = "";
  server.stdout.on("data", (chunk) => {
    output += chunk.toString();
  });
  server.stderr.on("data", (chunk) => {
    output += chunk.toString();
  });

  await waitForUrl(url, 30_000, () => output);
  return server;
}

async function waitForUrl(url, timeoutMs, getOutput) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await canFetch(url)) return;
    await new Promise((resolveTick) => setTimeout(resolveTick, 500));
  }
  throw new Error(`[ui-visual-diff] timed out waiting for ${url}\n${getOutput()}`);
}

async function canFetch(url) {
  try {
    const response = await fetch(url, { cache: "no-store" });
    await response.arrayBuffer();
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForImages(page) {
  await page.evaluate(async () => {
    await Promise.all(
      Array.from(document.images).map((image) => {
        if (image.complete) return undefined;
        return new Promise((resolveImage) => {
          image.onload = resolveImage;
          image.onerror = resolveImage;
        });
      }),
    );
  });
}

async function readPngBuffer(filePath) {
  const { readFile } = await import("node:fs/promises");
  return readFile(filePath);
}

function countVariedPixels(buffer) {
  const image = PNG.sync.read(buffer);
  let varied = 0;
  for (let index = 0; index < image.data.length; index += 4) {
    const red = image.data[index];
    const green = image.data[index + 1];
    const blue = image.data[index + 2];
    const nearBlack = red < 8 && green < 8 && blue < 8;
    const nearWhite = red > 247 && green > 247 && blue > 247;
    if (!nearBlack && !nearWhite) varied += 1;
  }
  return varied;
}

function parseArgs(argv) {
  const parsed = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith("--")) continue;
    const key = toCamelCase(arg.slice(2));
    const next = argv[index + 1];
    if (next && !next.startsWith("--")) {
      parsed[key] = next;
      index += 1;
    } else {
      parsed[key] = true;
    }
  }
  return parsed;
}

function stringOption(name, envValue, fallback) {
  const value = args[name] ?? envValue ?? fallback;
  return String(value);
}

function numberOption(name, envValue, fallback) {
  const raw = args[name] ?? envValue;
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value))
    throw new Error(`[ui-visual-diff] invalid number for ${name}: ${raw}`);
  return value;
}

function booleanOption(name, fallback) {
  const raw = args[name];
  if (raw === undefined) return fallback;
  if (raw === true) return true;
  return ["1", "true", "yes"].includes(String(raw).toLowerCase());
}

function toCamelCase(value) {
  return value.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
}

function relativePath(filePath) {
  return filePath
    .replace(`${process.cwd()}\\`, "")
    .replace(`${process.cwd()}/`, "")
    .replace(/\\/g, "/");
}

function withRuntimeScreen(url, screenName) {
  const parsed = new URL(url);
  parsed.searchParams.set("e2e", "1");
  parsed.searchParams.set("screen", screenName);
  return parsed.toString();
}

function printHelp() {
  console.log(`Usage: node tools/check-ui-visual-diff.mjs [options]

Captures the high-fidelity prototype home screen and the Cocos web runtime, then writes a PNG diff.

Options:
  --screen home                 Prototype screen hash to capture. Runtime URL must open the same screen.
  --runtime-url URL             Runtime page URL. Default: http://127.0.0.1:4173/index.html
  --runtime-root DIR            Static build directory to auto-serve when runtime URL is down.
  --prototype-path FILE         Prototype HTML path. Default: docs/prototypes/high-fidelity/index.html
  --out-dir DIR                 Output directory. Default: tmp/ui-visual-diff
  --pixel-threshold N           Per-pixel RGB delta threshold. Default: 48
  --max-diff-ratio N            Failure threshold used with --fail-on-diff. Default: 0.12
  --fail-on-diff                Exit nonzero when diff ratio exceeds --max-diff-ratio.
`);
}
