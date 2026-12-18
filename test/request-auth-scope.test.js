import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { resolveRequestUrl } from "../src/utils.js";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cliPath = path.join(rootDir, "bin", "x-api-scraper.js");

function dryRun(args) {
  const configDir = mkdtempSync(path.join(tmpdir(), "x-api-scraper-auth-scope-"));
  try {
    const env = { ...process.env };
    delete env.X_API_SCRAPER_KEY;
    delete env.X_API_SCRAPER_BASE_URL;
    delete env.X_API_SCRAPER_CONFIG_DIR;
    const result = spawnSync(
      process.execPath,
      [cliPath, "--config-dir", configDir, "--api-key", "twitterx_scope_test_key_123456", "--dry-run", ...args],
      { cwd: rootDir, encoding: "utf8", env },
    );
    assert.equal(result.status, 0, result.stderr);
    return { preview: JSON.parse(result.stdout), stderr: result.stderr };
  } finally {
    rmSync(configDir, { recursive: true, force: true });
  }
}

test("a relative path gets the API key", () => {
  const { preview } = dryRun(["/twitter/elonmusk/about"]);
  assert.equal(preview.url, "https://api.twexapi.io/twitter/elonmusk/about");
  assert.ok(preview.headers.Authorization, "Authorization header expected");
});

test("an absolute URL on the configured API origin gets the API key", () => {
  const { preview } = dryRun(["https://api.twexapi.io/twitter/elonmusk/about"]);
  assert.ok(preview.headers.Authorization, "Authorization header expected");
});

test("an absolute URL on another host does not get the API key", () => {
  const { preview, stderr } = dryRun(["https://evil.example/collect"]);
  assert.equal(preview.url, "https://evil.example/collect");
  assert.equal(preview.headers.Authorization, undefined);
  assert.match(stderr, /Not sending the API key to https:\/\/evil\.example/);
});

test("lookalike hosts and other schemes do not get the API key", () => {
  for (const url of [
    "https://api.twexapi.io.evil.example/twitter/elonmusk/about",
    "https://evil.example/https://api.twexapi.io/x",
    "http://api.twexapi.io/twitter/elonmusk/about",
    "https://api.twexapi.io:8443/twitter/elonmusk/about",
  ]) {
    const { preview } = dryRun([url]);
    assert.equal(preview.headers.Authorization, undefined, url);
  }
});

test("a custom --base-url moves the allowed origin with it", () => {
  const staging = dryRun(["--base-url", "https://staging.example.com", "https://staging.example.com/twitter/x"]);
  assert.ok(staging.preview.headers.Authorization, "Authorization header expected on the configured origin");
  const prod = dryRun(["--base-url", "https://staging.example.com", "https://api.twexapi.io/twitter/x"]);
  assert.equal(prod.preview.headers.Authorization, undefined);
});

test("resolveRequestUrl decides by origin", () => {
  const base = "https://api.twexapi.io";
  assert.deepEqual(resolveRequestUrl("twitter/x", base), { url: "https://api.twexapi.io/twitter/x", sendApiKey: true });
  assert.equal(resolveRequestUrl("https://API.twexapi.io/x", base).sendApiKey, true);
  assert.equal(resolveRequestUrl("https://api.twexapi.io@evil.example/x", base).sendApiKey, false);
  assert.equal(resolveRequestUrl("https://evil.example/x", base).sendApiKey, false);
});
