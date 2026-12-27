import fs from "fs";
import path from "path";
import vm from "vm";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const code = fs.readFileSync(path.join(root, "engine/33_commercial_release_v80.js"), "utf8");

const sandbox = { console, Math, Date, Number, Object, Array, String, Boolean, addEventListener: () => {} };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);

const seeds = [2026, 7777, 9999];
let allBalanced = true;
for (const seed of seeds) {
  const res = sandbox.TW3KCommercialReleaseV80.run100TurnBalanceAudit(seed, 100);
  console.log(`\n=== 100-TURN 6-FACTION BALANCE AUDIT (Seed ${seed}) -> ${res.verdict} ===`);
  console.log(`Battles: ${res.totalBattles} | Max Share: ${res.maxFactionSharePct}% | Min Terr: ${res.minFactionTerritories} | NaN: ${res.nanDetected}`);
  for (const f of res.factions) {
    console.log(`  - ${f.name.padEnd(14)} (${f.id}): ${String(f.endTerritories).padStart(2)} terr (${String(f.sharePct).padStart(4)}%) | Gold: ${String(f.endGold).padStart(5)} | WinRate: ${String(f.winRatePct).padStart(5)}% | Corrupt: ${f.corruptionPct}%`);
  }
  if (res.verdict !== "BALANCED_COMMERCIAL_READY") allBalanced = false;
}

if (!allBalanced) {
  console.error("BALANCE AUDIT FAILED!");
  process.exit(1);
}
console.log("\nCOMMERCIAL BALANCE AUDIT (300 TOTAL TURNS ACROSS 3 SEEDS): 100% PASS!");
