import { isAbsolute, relative, resolve } from "node:path"

export function projectRelativePath(cwd: string, path: string): string {
  const absolutePath = isAbsolute(path) ? path : resolve(cwd, path)
  const normalized = relative(cwd, absolutePath).replace(/\\/g, "/")
  return normalized.startsWith(".") ? normalized : `./${normalized}`
}
