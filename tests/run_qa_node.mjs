import fs from "fs";
import path from "path";
import vm from "vm";
import { performance } from "perf_hooks";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

// Dynamically discover scripts from index.html so QA runner never drifts out of sync
const scriptSrcs = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)]
  .map(m => m[1].replace(/^\.\//, ""))
  .filter(s => !s.startsWith("vendor/") && !/^https?:\/\//i.test(s));

// =========================================================================
// STATIC & FILESYSTEM INTEGRITY GATES (Node-only)
// =========================================================================
const staticChecks = [];
const runStatic = (name, fn) => {
  const t0 = performance.now();
  let ok = false, detail = "";
  try {
    const res = fn();
    if (typeof res === "object" && res !== null && "ok" in res) {
      ok = Boolean(res.ok);
      detail = res.detail || "";
    } else {
      ok = Boolean(res);
    }
  } catch (e) {
    ok = false;
    detail = e.message;
  }
  staticChecks.push({ name, ok, ms: Math.round((performance.now() - t0) * 10) / 10, detail });
};

runStatic("G1. Đồng bộ index.html với toàn bộ file JS trên ổ đĩa (data/engine/ui)", () => {
  const onDisk = [];
  for (const dir of ["data", "engine", "ui"]) {
    const files = fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith(".js"));
    for (const f of files) onDisk.push(`${dir}/${f}`);
  }
  const inHtml = new Set(scriptSrcs);
  const unloaded = onDisk.filter(f => !inHtml.has(f));
  const missing = scriptSrcs.filter(f => !fs.existsSync(path.join(root, f)));
  return {
    ok: unloaded.length === 0 && missing.length === 0,
    detail: unloaded.length || missing.length ? `unloaded=${unloaded.join(",")}; missing=${missing.join(",")}` : `${onDisk.length} modules synced`
  };
});

runStatic("G2. Toàn vẹn đường dẫn tài nguyên assets/* trên ổ đĩa (0 broken paths)", () => {
  const assetRefs = new Set();
  const scanFiles = ["index.html", ...scriptSrcs.filter(f => !f.startsWith("tests/"))];
  for (const rel of scanFiles) {
    const src = fs.readFileSync(path.join(root, rel), "utf8");
    for (const m of src.matchAll(/assets\/[A-Za-z0-9_./-]+\.(?:webp|png|jpg|jpeg|mp3|wav|ogg|mp4|svg)/g)) {
      assetRefs.add(m[0]);
    }
  }
  const broken = [...assetRefs].filter(p => !fs.existsSync(path.join(root, p)));
  return {
    ok: broken.length === 0,
    detail: broken.length ? `Broken (${broken.length}): ${broken.slice(0, 5).join(", ")}` : `${assetRefs.size}/${assetRefs.size} assets verified`
  };
});

runStatic("G3. Kiểm tra tĩnh 0-Micro trên toàn bộ mã nguồn engine/*", () => {
  const violations = [];
  for (const rel of scriptSrcs.filter(f => f.startsWith("engine/"))) {
    const src = fs.readFileSync(path.join(root, rel), "utf8");
    if (/MICRO_ALLOWED\s*[:=]\s*true\b/.test(src)) violations.push(rel);
  }
  return {
    ok: violations.length === 0,
    detail: violations.length ? `Violations: ${violations.join(", ")}` : "0 violations"
  };
});

// =========================================================================
// HEADLESS VM RUNTIME EXECUTION
// =========================================================================
const jsCode = scriptSrcs.map(m => fs.readFileSync(path.join(root, m), "utf8")).join("\n;\n");

const els = new Map();
function makeEl(id = "", tag = "div") {
  const cls = new Set();
  return {
    id, tagName: tag.toUpperCase(),
    _innerHTML: "",
    get innerHTML() { return this._innerHTML; },
    set innerHTML(v) {
      this._innerHTML = String(v ?? "");
      for (const m of this._innerHTML.matchAll(/id=["']([^"']+)["']/g)) {
        if (!els.has(m[1])) els.set(m[1], makeEl(m[1]));
      }
    },
    textContent: "", value: "", checked: false, disabled: false,
    width: 960, height: 545, clientWidth: 960, clientHeight: 545, offsetWidth: 960,
    style: {}, dataset: {}, className: "",
    classList: {
      add: (...a) => a.forEach(x => cls.add(x)),
      remove: (...a) => a.forEach(x => cls.delete(x)),
      toggle: (x, f) => { if (f === undefined) { if (cls.has(x)) cls.delete(x); else cls.add(x); } else if (f) cls.add(x); else cls.delete(x); },
      contains: x => cls.has(x),
    },
    addEventListener: () => {}, removeEventListener: () => {},
    querySelector: () => makeEl(), querySelectorAll: () => [],
    appendChild(ch) { if (ch && ch._innerHTML !== undefined) this._innerHTML += ch._innerHTML || ch.textContent || ""; return ch; },
    remove: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 545 }),
    getContext: () => new Proxy({}, {
      get: (t, k) => {
        if (k === "measureText") return s => ({ width: String(s).length * 7 });
        if (k === "createLinearGradient" || k === "createRadialGradient") return () => ({ addColorStop: () => {} });
        return () => {};
      }
    })
  };
}
for (const m of html.matchAll(/id=["']([^"']+)["']/g)) {
  if (!els.has(m[1])) els.set(m[1], makeEl(m[1]));
}
const doc = {
  documentElement: { dataset: {}, setAttribute: () => {}, getAttribute: () => "parchment" },
  body: makeEl("body", "body"), head: makeEl("head", "head"),
  getElementById: id => els.get(id) || null,
  querySelector: () => makeEl(), querySelectorAll: () => [],
  createElement: tag => makeEl("", tag),
  addEventListener: () => {}, removeEventListener: () => {},
};
const storage = new Map();
const sandbox = {
  console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Map, Set, Error, TypeError,
  parseInt, parseFloat, isNaN, isFinite, performance,
  setTimeout: () => 0, clearTimeout: () => {},
  setInterval: () => 0, clearInterval: () => {},
  requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
  addEventListener: () => {}, removeEventListener: () => {},
  innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1,
  document: doc,
  localStorage: {
    getItem: k => storage.has(k) ? storage.get(k) : null,
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k),
    clear: () => storage.clear(),
  },
  navigator: { clipboard: { writeText: () => Promise.resolve() } },
  confirm: () => true, alert: () => {},
};
sandbox.window = sandbox;
sandbox.self = sandbox;

vm.createContext(sandbox);
vm.runInContext(jsCode, sandbox, { filename: "tw3k_bundle.js" });

const t0 = performance.now();
vm.runInContext(`
  App.init();
  Campaign.init();
  const sel = document.getElementById("qaScenarioSelect");
  if (sel) sel.value = Object.keys(SCENARIOS)[0];
  QAMetaSuite.runQATests();
`, sandbox);
const elapsed = Math.round(performance.now() - t0);

const runtimeResults = vm.runInContext("QAMetaSuite.lastQaResults", sandbox);
const groups = vm.runInContext("QAMetaSuite.lastGroupSummary", sandbox);

const allResults = [...staticChecks, ...runtimeResults];
const passed = allResults.filter(r => r.ok).length;
const failed = allResults.filter(r => !r.ok);

console.log(`V107.0 TW:3K CLEAN 4-CORNER HUD + 100% VIETNAMESE POLISH COMPACT QA: ${passed}/${allResults.length} PASS in ${elapsed}ms (${staticChecks.length} static gates + ${runtimeResults.length} runtime checks across ${groups.length} domains)`);
for (const s of staticChecks) {
  console.log(`  [${s.ok ? "PASS" : "FAIL"}] ${s.name} (${s.ms}ms)${s.detail ? " — " + s.detail : ""}`);
}
for (const g of groups) {
  console.log(`  [${g.pass === g.total ? "PASS" : "FAIL"}] ${g.id}. ${g.title}: ${g.pass}/${g.total} (${g.ms}ms)`);
}
if (failed.length) {
  console.error("\nFAILED CHECKS:");
  failed.forEach(f => console.error("  FAIL:", f.name, "->", f.detail || f.err || ""));
  process.exit(1);
}
