// Stable Minecraft releases each loader publishes builds for, newest first.
// Fetched when the Mod Loader form opens; null when the lookup fails, so the
// form can fall back to a free-text field.

const lookupTimeoutMs = 5_000

const fetchJson = async (url: string): Promise<unknown> => {
  const res = await fetch(url, { signal: AbortSignal.timeout(lookupTimeoutMs) })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res.json()
}

// Fabric lists every game version it has intermediary mappings for, newest
// first, with snapshots and pre-releases marked unstable.
const fabricVersions = async (): Promise<string[]> => {
  const body = (await fetchJson(
    'https://meta.fabricmc.net/v2/versions/game',
  )) as { version: string; stable: boolean }[]
  return body.filter((v) => v.stable).map((v) => v.version)
}

// NeoForge build numbers encode the Minecraft version they target:
// 21.8.54 is for 1.21.8, 21.0.167 for 1.21, and from the 26.x year-based
// releases on, 26.1.0.3 is for 26.1 and 26.1.2.7 for 26.1.2. Betas and
// pre-release builds carry a suffix and are skipped.
export const neoforgeMinecraftVersion = (build: string): string | null => {
  if (!/^\d+(\.\d+)+$/.test(build)) return null
  const [a, b, c] = build.split('.').map(Number)
  if (a >= 26) {
    if (b === undefined || c === undefined) return null
    return c === 0 ? `${a}.${b}` : `${a}.${b}.${c}`
  }
  if (b === undefined) return null
  return b === 0 ? `1.${a}` : `1.${a}.${b}`
}

const compareVersions = (x: string, y: string): number => {
  const xs = x.split('.').map(Number)
  const ys = y.split('.').map(Number)
  for (let i = 0; i < Math.max(xs.length, ys.length); i++) {
    const d = (xs[i] ?? 0) - (ys[i] ?? 0)
    if (d !== 0) return d
  }
  return 0
}

const neoforgeVersions = async (): Promise<string[]> => {
  const body = (await fetchJson(
    'https://maven.neoforged.net/api/maven/versions/releases/net/neoforged/neoforge',
  )) as { versions: string[] }
  const versions = new Set<string>()
  for (const build of body.versions) {
    const mc = neoforgeMinecraftVersion(build)
    if (mc) versions.add(mc)
  }
  return [...versions].sort(compareVersions).reverse()
}

export const supportedMinecraftVersions = async (
  loader: 'neoforge' | 'fabric',
): Promise<string[] | null> => {
  try {
    const versions =
      loader === 'neoforge' ? await neoforgeVersions() : await fabricVersions()
    return versions.length ? versions : null
  } catch (e) {
    console.warn(`Could not list Minecraft versions for ${loader}:`, e)
    return null
  }
}
