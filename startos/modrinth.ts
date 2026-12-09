import { z } from '@start9labs/start-sdk'
import type { StandaloneModLoader } from './fileModels/store.json'

const lookupTimeoutMs = 5_000
const popularModLimit = 50

const searchResults = z.object({
  hits: z.array(
    z.object({
      slug: z.string().min(1),
      title: z.string().min(1),
      client_side: z.string(),
      server_side: z.string(),
    }),
  ),
})

export type PopularMod = {
  slug: string
  title: string
  // Whether players must, may, or can't install it alongside the server.
  client: 'required' | 'optional' | 'unsupported'
}

const clientSide = (value: string): PopularMod['client'] =>
  value === 'required' || value === 'unsupported' ? value : 'optional'

// The most-downloaded mods that run on a server for this loader and
// Minecraft version, or null when Modrinth can't be reached.
const searchPopularMods = async (
  loader: StandaloneModLoader,
  minecraftVersion: string,
): Promise<PopularMod[] | null> => {
  const url = new URL('https://api.modrinth.com/v2/search')
  url.searchParams.set('limit', String(popularModLimit))
  url.searchParams.set('index', 'downloads')
  url.searchParams.set(
    'facets',
    JSON.stringify([
      ['project_type:mod'],
      [`categories:${loader}`],
      [`versions:${minecraftVersion}`],
      ['server_side:required', 'server_side:optional'],
      // Libraries do nothing alone and arrive as dependencies anyway.
      ['categories!=library'],
    ]),
  )
  try {
    const res = await fetch(url, {
      // Modrinth asks API clients for an identifying User-Agent.
      headers: { 'User-Agent': 'Start9Labs/minecraft-startos' },
      signal: AbortSignal.timeout(lookupTimeoutMs),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const { hits } = searchResults.parse(await res.json())
    return hits.length
      ? hits.map((hit) => ({
          slug: hit.slug,
          title: hit.title,
          client: clientSide(hit.client_side),
        }))
      : null
  } catch (e) {
    console.warn(
      `Could not list popular ${loader} mods for ${minecraftVersion}:`,
      e,
    )
    return null
  }
}

// The form and its prefill both need the list; fetch it once per opening.
const cacheMs = 60_000
const cache = new Map<
  string,
  { at: number; mods: Promise<PopularMod[] | null> }
>()

export const popularMods = (
  loader: StandaloneModLoader,
  minecraftVersion: string,
): Promise<PopularMod[] | null> => {
  const key = `${loader}:${minecraftVersion}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < cacheMs) return hit.mods
  const mods = searchPopularMods(loader, minecraftVersion)
  cache.set(key, { at: Date.now(), mods })
  return mods
}

const projectVersions = z.array(z.object({ version_type: z.string() }))

const allowedTypes: Record<string, string[]> = {
  release: ['release'],
  beta: ['release', 'beta'],
  alpha: ['release', 'beta', 'alpha'],
}

// Whether Modrinth has a build of the mod for this loader and Minecraft
// version on the given channel. null when Modrinth can't answer, so a
// save is not blocked by an outage.
const hasBuild = async (
  slug: string,
  channel: 'release' | 'beta' | 'alpha',
  loader: StandaloneModLoader,
  minecraftVersion: string,
): Promise<boolean | null> => {
  const url = new URL(
    `https://api.modrinth.com/v2/project/${encodeURIComponent(slug)}/version`,
  )
  // Many NeoForge 1.20.1 mods are tagged forge; err towards allowing them.
  const loaders =
    loader === 'neoforge' && minecraftVersion === '1.20.1'
      ? ['neoforge', 'forge']
      : [loader]
  url.searchParams.set('loaders', JSON.stringify(loaders))
  url.searchParams.set('game_versions', JSON.stringify([minecraftVersion]))
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Start9Labs/minecraft-startos' },
      signal: AbortSignal.timeout(lookupTimeoutMs),
    })
    if (res.status === 404) return false
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const versions = projectVersions.parse(await res.json())
    return versions.some((v) => allowedTypes[channel].includes(v.version_type))
  } catch (e) {
    console.warn(`Could not check ${slug} on Modrinth:`, e)
    return null
  }
}

// The image refuses to start when any listed mod has no matching build,
// so the server would restart forever. Pinned versions are the user's
// call and are not checked.
export const unavailableMods = async (
  mods: { slug: string; version?: string }[],
  loader: StandaloneModLoader,
  minecraftVersion: string,
): Promise<string[]> => {
  const results = await Promise.all(
    mods.map(async (mod) => {
      const channel = !mod.version
        ? 'release'
        : mod.version === 'beta' || mod.version === 'alpha'
          ? mod.version
          : null
      if (!channel) return null
      const ok = await hasBuild(mod.slug, channel, loader, minecraftVersion)
      return ok === false ? mod.slug : null
    }),
  )
  return results.filter((slug): slug is string => slug !== null)
}
