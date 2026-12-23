export function formatContentListWithBunFmt(options: { contentListOutputPath: string; cwd: string }) {
  const result = Bun.spawnSync(["bun", "fmt", "--no-script", options.contentListOutputPath], {
    cwd: options.cwd,
    stderr: "inherit",
    stdout: "inherit",
  })

  if (result.exitCode !== 0) {
    throw new Error(`bun fmt could not format ${options.contentListOutputPath} (exit code ${result.exitCode}).`)
  }
}
