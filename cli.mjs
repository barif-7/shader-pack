#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, lstatSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

function findNaga() {
  const candidates = process.env.NAGA_BIN ? [process.env.NAGA_BIN] : ["naga", join(homedir(), ".cargo", "bin", "naga")];
  for (const command of candidates) {
    try {
      execFileSync(command, ["--version"], { stdio: "ignore", timeout: 5000 });
      return command;
    } catch { /* try the next installation */ }
  }
}

function build(args) {
  const help = "Usage: shader-pack INPUT_DIR OUTPUT_DIR [--require-naga]";
  if (args.includes("--help")) return console.log(help);
  if (args.length !== 2 && !(args.length === 3 && args[2] === "--require-naga")) throw Error(help);
  const input = resolve(args[0]);
  const output = resolve(args[1]);
  const required = args.includes("--require-naga");
  const sources = readdirSync(input, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith(".wgsl"))
    .map(entry => entry.name.slice(0, -5)).sort();
  if (!sources.length) throw Error("No .wgsl files found");
  const seen = new Set();
  for (const id of sources) {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(id) || seen.has(id.toLowerCase())) {
      throw Error("Invalid or conflicting shader name: " + id);
    }
    seen.add(id.toLowerCase());
  }
  const naga = findNaga();
  if (!naga && required) throw Error("Naga is required but unavailable");
  if (!naga) console.warn("No Naga. Copying sources without validation or compilation.");
  if (existsSync(output)) throw Error("Choose a new output directory");
  mkdirSync(output);
  const manifest = [];
  let failed = false;
  for (const id of sources) {
    const dir = join(output, id);
    mkdirSync(dir);
    const formats = [];
    const record = (format, name) => formats.push({ format, ok: true, path: id + "/" + name });
    for (const ext of ["wgsl", "glsl", "metal"]) {
      const file = id + "." + ext;
      const from = join(input, file);
      if (!existsSync(from) || !lstatSync(from, { throwIfNoEntry: false })?.isFile()) continue;
      copyFileSync(from, join(dir, file));
      record(ext, file);
    }
    for (const [format, ext, nagaExt] of [["spirv", "spv", "spv"], ["msl", "msl", "metal"]]) {
      if (!naga) {
        formats.push({ format, ok: false, note: "naga unavailable" });
        continue;
      }
      const target = join(dir, ".compiled." + nagaExt);
      try {
        execFileSync(naga, [join(dir, id + ".wgsl"), target], { stdio: "pipe", timeout: 30000 });
        if (!statSync(target).size) throw Error("empty output");
        const file = id + "." + ext;
        if (target !== join(dir, file)) renameSync(target, join(dir, file));
        record(format, file);
      } catch (error) {
        failed = true;
        console.error(id, format, error.stderr?.toString() || error.message);
        formats.push({ format, ok: false, note: "compilation failed" });
      }
    }
    manifest.push({ id, formats });
    console.log(id, formats.filter(f => f.ok).map(f => f.format).join(", "));
  }
  writeFileSync(join(output, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  if (failed) process.exitCode = 1;
}

try { build(process.argv.slice(2)); }
catch (error) { console.error(error.message); process.exitCode = 1; }
