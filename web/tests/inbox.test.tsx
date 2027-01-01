import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

it("classifies overlapping folders without allocating Wasm memory", () => {
  const bytes = readFileSync(resolve("src/workspace/inbox.wasm"));
  const module = new WebAssembly.Module(bytes);
  expect(WebAssembly.Module.imports(module)).toEqual([]);
  const { folders, memory } = new WebAssembly.Instance(module).exports;
  const classify = folders as (a: number, s: number, star: number) => number;
  const masks = Array.from({ length: 8 }, (_, i) =>
    classify(i & 1, (i >> 1) & 1, i >> 2),
  );
  expect(masks).toEqual([1, 8, 4, 12, 3, 10, 6, 14]);
  expect((memory as WebAssembly.Memory).buffer.byteLength).toBe(0);
});
