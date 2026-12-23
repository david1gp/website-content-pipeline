import { beforeEach, describe, expect, test } from "bun:test"
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { contentProcess } from "../src/contentProcess.js"
import { formatContentListWithBiome, formatContentListWithBunFmt } from "../src/index.js"

let root: string
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "content-format-"))
  mkdirSync(join(root, "content"), { recursive: true })
  writeFileSync(join(root, "content", "2026-05-20-post.md"), "---\ntitle: Post\n---\n\nBody.\n", "utf-8")
  writeFileSync(join(root, "bunfig.toml"), "[fmt]\nsemi = false\n", "utf-8")
  // stand-in for the consuming project's Biome: only records that it was called
  mkdirSync(join(root, "node_modules", ".bin"), { recursive: true })
  const biome = join(root, "node_modules", ".bin", "biome")
  writeFileSync(biome, '#!/bin/sh\necho "$@" > biome-called\n', "utf-8")
  chmodSync(biome, 0o775)
})

async function contentListGenerate(format: { formatContentList?: true; formatContentListWithBiome?: true }) {
  await contentProcess(
    {
      cwd: root,
      contentDir: "content",
      publicContentDir: "content",
      publicBlogDir: "content",
      imagePromptsDir: "image-prompts",
      contentListOutputPath: "contentList.ts",
      imageOriginalsDir: "images",
      imageOptimizedDir: "public/images",
      logLevel: 0,
      optimizeImages: false,
      generateMissingImages: false,
      generateImagePrompts: false,
      runCodexImageGeneration: false,
      ...format,
    },
    [],
  )
  return readFileSync(join(root, "contentList.ts"), "utf-8")
}

const UNFORMATTED = 'export type { ContentEntry } from "@adaptive-ds/website-content-pipeline";'
const FORMATTED = 'export type { ContentEntry } from "@adaptive-ds/website-content-pipeline"\n'

describe("content list formatting", () => {
  test("leaves the list unformatted by default", async () => {
    expect(await contentListGenerate({})).toContain(UNFORMATTED)
    expect(existsSync(join(root, "biome-called"))).toBe(false)
  })

  test("formatContentList runs bun fmt with the consuming project's settings", async () => {
    expect(await contentListGenerate({ formatContentList: true })).toContain(FORMATTED)
    expect(existsSync(join(root, "biome-called"))).toBe(false)
  })

  test("formatContentListWithBiome still runs Biome", async () => {
    await contentListGenerate({ formatContentListWithBiome: true })
    expect(readFileSync(join(root, "biome-called"), "utf-8")).toContain("format --write")
  })

  test("runs only bun fmt when both options are set", async () => {
    const list = await contentListGenerate({ formatContentList: true, formatContentListWithBiome: true })
    expect(list).toContain(FORMATTED)
    expect(existsSync(join(root, "biome-called"))).toBe(false)
  })

  test("exported functions format the given file", () => {
    const file = join(root, "list.ts")
    writeFileSync(file, "export const list = {a:1};\n", "utf-8")
    formatContentListWithBunFmt({ contentListOutputPath: file, cwd: root })
    expect(readFileSync(file, "utf-8")).toBe("export const list = { a: 1 }\n")

    formatContentListWithBiome({ contentListOutputPath: file, cwd: root })
    expect(readFileSync(join(root, "biome-called"), "utf-8")).toContain(file)
  })
})
