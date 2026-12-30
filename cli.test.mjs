import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function sandbox(t) {
  const input = mkdtempSync(join(tmpdir(), "shader-test-"));
  t.after(() => rmSync(input, { recursive: true, force: true }));
  const output = join(input, "out");
  const run = (...args) => spawnSync(process.execPath, ["cli.mjs", input, output, ...args], {
    env: { ...process.env, NAGA_BIN: join(input, "missing") }, encoding: "utf8"
  });
  return { input, output, run };
}

test("source-only mode, stable ordering and portable paths", t => {
  const { input, output, run } = sandbox(t);
  for (const name of ["b.wgsl", "a.wgsl", "a.glsl", "b.metal"]) writeFileSync(join(input, name), "// source");
  assert.equal(run().status, 0);
  const items = JSON.parse(readFileSync(join(output, "manifest.json")));
  assert.deepEqual(items.map(x => x.id), ["a", "b"]);
  assert.deepEqual(items[0].formats.filter(f => f.ok).map(f => f.path), ["a/a.wgsl", "a/a.glsl"]);
  assert.equal(items[1].formats.find(f => f.format === "spirv").ok, false);
  assert.equal(run().status, 1);
});
test("strict builds fail early when Naga is missing", t => {
  const { input, output, run } = sandbox(t);
  writeFileSync(join(input, "sun.wgsl"), "// source");
  assert.equal(run("--require-naga").status, 1);
  assert.equal(existsSync(output), false);
});
test("reject empty input and invalid identifiers", t => {
  const { input, run } = sandbox(t);
  assert.equal(run().status, 1);
  writeFileSync(join(input, "bad name.wgsl"), "");
  assert.equal(run().status, 1);
});
test("compile the example when Naga is installed", t => {
  const path = mkdtempSync(join(tmpdir(), "naga-test-"));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  const out = join(path, "bundle");
  const result = spawnSync(process.execPath, ["cli.mjs", "examples", out, "--require-naga"], { encoding: "utf8" });
  if (result.stderr.includes("Naga is required but unavailable")) return t.skip("Install naga-cli to test compiled formats");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(join(out, "bands/bands.spv")).readUInt32LE(0), 0x07230203);
  assert.match(readFileSync(join(out, "bands/bands.msl"), "utf8"), /fragment/);
});
