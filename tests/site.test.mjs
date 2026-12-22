// Integrity checks for the static site. Zero dependencies: run with `node --test`.
//
// These catch the mistakes that actually break a deploy of this repo: a tool
// whose script has a syntax error, a page that references a file that isn't
// there, or a landing-page card that links to a missing tool.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tools = fs
  .readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(root, entry.name, "index.html")))
  .map((entry) => entry.name);

const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");
const isLocal = (ref) => ref && !/^(https?:|data:|mailto:|#|\/\/)/i.test(ref);
const attrs = (html, tag, attr) =>
  [...html.matchAll(new RegExp(`<${tag}\\b[^>]*\\b${attr}\\s*=\\s*["']([^"']+)["'][^>]*>`, "gi"))].map((m) => ({
    value: m[1],
    tag: m[0],
  }));

test("there are tools to check", () => {
  assert.ok(tools.length >= 11, `found only ${tools.length} tool folders`);
});

test("every landing-page card links to an existing tool, and every tool has a card", () => {
  const landing = read("index.html");
  const linked = attrs(landing, "a", "href")
    .map((a) => a.value)
    .filter((href) => /^\.\/[\w-]+\/$/.test(href))
    .map((href) => href.slice(2, -1));
  for (const slug of linked) assert.ok(tools.includes(slug), `landing page links to missing tool "${slug}"`);
  for (const slug of tools) assert.ok(linked.includes(slug), `tool "${slug}" has no card on the landing page`);
});

for (const tool of tools) {
  test(`${tool}: local files referenced by index.html exist`, () => {
    const html = read(tool, "index.html");
    const refs = [
      ...attrs(html, "script", "src"),
      ...attrs(html, "link", "href"),
      ...attrs(html, "img", "src"),
    ].map((r) => r.value.split(/[?#]/)[0]);
    for (const ref of refs.filter(isLocal)) {
      const target = ref.startsWith("/") ? path.join(root, ref) : path.resolve(root, tool, ref);
      assert.ok(fs.existsSync(target), `${tool}/index.html references missing file ${ref}`);
    }
  });

  test(`${tool}: scripts parse`, () => {
    const html = read(tool, "index.html");
    for (const { value, tag } of attrs(html, "script", "src").filter((s) => isLocal(s.value))) {
      const file = path.resolve(root, tool, value.split(/[?#]/)[0]);
      // Module scripts may use top-level await, so check them as modules.
      const asModule = /type\s*=\s*["']module["']/i.test(tag);
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "codex-check-"));
      const copy = path.join(dir, asModule ? "check.mjs" : "check.cjs");
      fs.copyFileSync(file, copy);
      const result = spawnSync(process.execPath, ["--check", copy], { encoding: "utf8" });
      fs.rmSync(dir, { recursive: true, force: true });
      assert.equal(result.status, 0, `${tool}/${value} has a syntax error:\n${result.stderr}`);
    }
  });

  test(`${tool}: manifest is valid JSON with a name`, () => {
    const manifest = JSON.parse(read(tool, "manifest.webmanifest"));
    assert.ok(manifest.name || manifest.short_name, `${tool} manifest has no name`);
  });

  test(`${tool}: page has a title, a viewport and a language`, () => {
    const html = read(tool, "index.html");
    assert.match(html, /<title>[^<]+<\/title>/i, "missing <title>");
    assert.match(html, /<meta[^>]+name=["']viewport["']/i, "missing viewport meta");
    assert.match(html, /<html[^>]+lang=/i, "missing lang on <html>");
  });

  test(`${tool}: can work offline (registers a service worker from a file)`, () => {
    // Inline scripts are blocked by each page's CSP (script-src 'self'), so
    // registration has to come from a file: sw-register.js or the app's own.
    const html = read(tool, "index.html");
    const viaShared = /<script[^>]+src=["']\.\.\/sw-register\.js["']/.test(html);
    const viaApp = /serviceWorker\s*\.\s*register/.test(read(tool, "app.js"));
    assert.ok(viaShared || viaApp, `${tool} never registers a service worker`);
    assert.ok(!/<script>[^<]*serviceWorker/.test(html), `${tool} has an inline service-worker script (blocked by CSP)`);
  });
}

test("shared service worker files are valid", () => {
  for (const file of ["service-worker.js", "sw-register.js"]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "codex-check-"));
    const copy = path.join(dir, "check.cjs");
    fs.copyFileSync(path.join(root, file), copy);
    const result = spawnSync(process.execPath, ["--check", copy], { encoding: "utf8" });
    fs.rmSync(dir, { recursive: true, force: true });
    assert.equal(result.status, 0, `${file} has a syntax error:\n${result.stderr}`);
  }
});
