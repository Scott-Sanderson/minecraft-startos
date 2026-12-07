import { z } from '@start9labs/start-sdk'
import type { StandaloneModLoader } from './fileModels/store.json'

const lookupTimeoutMs = 5_000
const fabricGameVersions = z.array(
  z.object({ version: z.string().min(1), stable: z.boolean() }),
)
const neoForgeBuilds = z.object({ versions: z.array(z.string()) })

const fetchJson = async (url: string): Promise<unknown> => {
  const res = await fetch(url, { signal: AbortSignal.timeout(lookupTimeoutMs) })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res.json()
}

const fabricVersions = async (): Promise<string[]> => {
  const body = fabricGameVersions.parse(
    await fetchJson('https://meta.fabricmc.net/v2/versions/game'),
  )
  return body.filter((v) => v.stable).map((v) => v.version)
}

// NeoForge adds a fourth component for year-based builds.
export const neoforgeMinecraftVersion = (build: string): string | null => {
  if (!/^\d+(\.\d+){2,3}$/.test(build)) return null
  const parts = build.split('.')
  const [major, minor, patch] = parts.length === 3 ? ['1', ...parts] : parts
  return patch === '0' ? `${major}.${minor}` : `${major}.${minor}.${patch}`
}

const neoforgeVersions = async (): Promise<string[]> => {
  const body = neoForgeBuilds.parse(
    await fetchJson(
      'https://maven.neoforged.net/api/maven/versions/releases/net/neoforged/neoforge',
    ),
  )
  // NeoForge ships Minecraft 1.20.1 under net.neoforged:forge.
  const versions = new Set(['1.20.1'])
  for (const build of body.versions) {
    const mc = neoforgeMinecraftVersion(build)
    if (mc) versions.add(mc)
  }
  return [...versions].sort((a, b) =>
    b.localeCompare(a, 'en', { numeric: true }),
  )
}

// The release list does not restrict manual entry.
export const supportedMinecraftVersions = async (
  loader: StandaloneModLoader,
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
