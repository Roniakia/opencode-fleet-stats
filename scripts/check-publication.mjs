import { readdir, readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import path from "node:path"

const root = fileURLToPath(new URL("../", import.meta.url))
// Explicit publication roots: never inspect or publish a local runtime cache.
const roots = ["src", "test", "preview", "scripts", "docs", ".github", "README.md", "VERIFICATION.md", "CHANGELOG.md", "LICENSE", "package.json", "package-lock.json", "tsconfig.json", "vite.config.ts", "dist/gui-experimental.cjs"]
const patterns = [
  ["absolute user path", /\/(?:Users|home)\/[^\s"'<>]+/],
  ["private LAN address", /\b(?:192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/],
  ["tailnet address", /\b100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b/],
  ["private key material", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ["GitHub credential", /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/],
  ["private host domain", /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:internal|ts\.net)\b/],
]
async function files(relative) {
  const absolute = path.join(root, relative)
  const entries = await readdir(absolute, { withFileTypes: true }).catch((error) => {
    if (error.code === "ENOTDIR") return null
    throw error
  })
  if (!entries) return [relative]
  return (await Promise.all(entries.map((entry) => {
    if (entry.isSymbolicLink()) throw new Error(`Unexpected publication symlink: ${relative}/${entry.name}`)
    return files(path.join(relative, entry.name))
  }))).flat()
}
let checked = 0
const failures = []
for (const relative of (await Promise.all(roots.map(files))).flat()) {
  const contents = await readFile(path.join(root, relative))
  checked++
  if (relative.endsWith(".png")) {
    if (!contents.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
      failures.push(`${relative}: invalid PNG signature`)
      continue
    }
    let offset = 8
    while (offset < contents.length) {
      const length = contents.readUInt32BE(offset)
      const type = contents.toString("ascii", offset + 4, offset + 8)
      if (!["IHDR", "IDAT", "IEND"].includes(type)) failures.push(`${relative}: unexpected image metadata (${type})`)
      offset += length + 12
    }
    if (offset !== contents.length) failures.push(`${relative}: invalid PNG chunk length`)
    continue
  }
  const text = contents.toString("utf8")
  for (const [label, pattern] of patterns) {
    if (pattern.test(text)) failures.push(`${relative}: ${label}`)
  }
}
const manifest = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"))
const expected = ["dist/gui-experimental.cjs", "README.md", "LICENSE", "CHANGELOG.md"]
if (JSON.stringify(manifest.files) !== JSON.stringify(expected)) failures.push("package.json: unexpected package allowlist")
if (manifest.license !== "MIT") failures.push("package.json: expected MIT license")
const cache = await readFile(path.join(root, "src/gui/cache.ts"), "utf8")
if (!/emptyFleet:\s*FleetState\s*=\s*\{\s*v:\s*1,\s*servers:\s*\{\s*\}\s*\}/.test(cache)) failures.push("cache.ts: default store must be empty")
if (failures.length) {
  console.error(failures.join("\n"))
  process.exitCode = 1
} else {
  console.log(`Publication hygiene passed: ${checked} files checked; MIT license, empty store and package allowlist verified.`)
}
