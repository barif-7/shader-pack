# Shader Pack

Bundle a directory of WGSL shaders into a portable manifest. Compile Metal Shading Language and SPIR-V with the optional Naga CLI. Include hand-written GLSL or Metal alongside each shader when needed.

## Build the example

Use Node.js 20 or later. No npm dependencies are required.

```sh
node cli.mjs examples out
cat out/manifest.json
```

For compiled targets install Naga with `cargo install naga-cli`, then run `node cli.mjs examples compiled --require-naga`. The CLI checks PATH and ~/.cargo/bin. Set NAGA_BIN to choose an explicit executable.

## Input and output

Use pairs like `sky.wgsl` and `sky.glsl`. Filenames must begin with an ASCII letter or digit and may also include underscores and hyphens. Only regular files directly in the input directory are read. Choose a fresh output directory each time.

| Format | Origin | Output |
|---|---|---|
| WGSL | Source | sky/sky.wgsl |
| GLSL | Optional source | sky/sky.glsl |
| Metal | Optional source | sky/sky.metal |
| SPIR-V | Compiled from WGSL | sky/sky.spv |
| MSL | Compiled from WGSL | sky/sky.msl |

Read `manifest.json` as an array of entries with an `id` and a `formats` array. Each successful format includes a path relative to the manifest. Missing Naga leaves compiled targets unavailable and copies the sources without validation. A compilation error returns a nonzero status even if other targets succeed.

Run `npm test` for the CLI checks. [MIT license](LICENSE)
