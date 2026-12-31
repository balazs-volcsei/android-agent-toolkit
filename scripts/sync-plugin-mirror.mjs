#!/usr/bin/env node
/**
 * Mirrors `.agents/skills/` into native Antigravity plugin `skills/` (real files,
 * Windows-safe) and validates plugin manifests, templates, and rule byte limits.
 *
 * Usage:
 *   node scripts/sync-plugin-mirror.mjs          # sync `.agents/skills/` -> `skills/`
 *   node scripts/sync-plugin-mirror.mjs --check  # verify parity, JSON validity, & rule size limits
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const srcRoot = path.join(root, ".agents", "skills");
const dstRoot = path.join(root, "skills");
const checkOnly = process.argv.includes("--check");

function listFilesRecursive(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(full, base));
    } else if (entry.isFile()) {
      results.push(path.relative(base, full).split(path.sep).join("/"));
    }
  }
  return results.sort();
}

function validateJsonFiles() {
  const jsonPaths = [
    "plugin.json",
    "templates/environment.json",
    "templates/plugins.json",
    "templates/skills.json",
  ];
  for (const rel of jsonPaths) {
    const full = path.join(root, rel);
    const raw = fs.readFileSync(full, "utf8");
    JSON.parse(raw);
  }
  console.log(`Validated ${jsonPaths.length} JSON files.`);
}

function validateRuleByteLimits() {
  const maxBytes = 24_000;
  const agentsBytes = fs.statSync(path.join(root, "AGENTS.md")).size;
  const designBytes = fs.statSync(path.join(root, "DESIGN.md")).size;
  const combinedBytes = agentsBytes + designBytes;
  console.log(
    `Rule sizes: AGENTS.md=${agentsBytes}B, DESIGN.md=${designBytes}B, expanded rules/AGENTS.md≈${combinedBytes}B (limit ${maxBytes}B).`
  );
  if (combinedBytes > maxBytes) {
    throw new Error(
      `Combined AGENTS.md + DESIGN.md (${combinedBytes}B) exceeds Antigravity's ${maxBytes}B per-rule limit.`
    );
  }
}

function syncOrCheckMirror() {
  const srcFiles = listFilesRecursive(srcRoot);
  if (srcFiles.length === 0) {
    throw new Error("No files found under .agents/skills/");
  }

  if (checkOnly) {
    const dstFiles = listFilesRecursive(dstRoot);
    if (JSON.stringify(srcFiles) !== JSON.stringify(dstFiles)) {
      throw new Error(
        `Skill mirror file list mismatch.\nExpected: ${srcFiles.join(", ")}\nActual:   ${dstFiles.join(", ")}\nRun: node scripts/sync-plugin-mirror.mjs`
      );
    }
    for (const rel of srcFiles) {
      const a = fs.readFileSync(path.join(srcRoot, rel), "utf8");
      const b = fs.readFileSync(path.join(dstRoot, rel), "utf8");
      if (a !== b) {
        throw new Error(
          `Skill mirror content mismatch for '${rel}'. Run: node scripts/sync-plugin-mirror.mjs`
        );
      }
    }
    console.log(`Verified mirror parity for ${srcFiles.length} skill file(s).`);
    return;
  }

  fs.rmSync(dstRoot, { recursive: true, force: true });
  for (const rel of srcFiles) {
    const srcPath = path.join(srcRoot, rel);
    const dstPath = path.join(dstRoot, rel);
    fs.mkdirSync(path.dirname(dstPath), { recursive: true });
    fs.copyFileSync(srcPath, dstPath);
  }
  console.log(`Synced ${srcFiles.length} skill file(s) from .agents/skills/ -> skills/.`);
}

syncOrCheckMirror();
validateJsonFiles();
validateRuleByteLimits();
