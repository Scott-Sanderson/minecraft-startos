import { z } from '@start9labs/start-sdk'
import type { ModEntry, StandaloneModLoader } from './fileModels/store.json'
import { legacyNeoForgeMinecraftVersion } from './minecraftVersions'
import { modrinthJson } from './modpacks'

const lookupTimeoutMs = 5_000
const projectVersions = z.array(z.object({ version_type: z.string() }))

// The version types the image accepts for each channel.
const channelTypes = {
  release: ['release'],
  beta: ['release', 'beta'],
  alpha: ['release', 'beta', 'alpha'],
} as const

type Channel = keyof typeof channelTypes

const channelOf = (mod: ModEntry): Channel | null =>
  !mod.version
    ? 'release'
    : mod.version === 'beta' || mod.version === 'alpha'
      ? mod.version
      : null

// false when Modrinth has no such project or no build on the channel;
// null when Modrinth cannot answer, so an outage never blocks a save.
const hasBuild = async (
  slug: string,
  channel: Channel,
  loader: StandaloneModLoader,
  minecraftVersion: string,
): Promise<boolean | null> => {
  // Many NeoForge 1.20.1 mods are tagged forge; err towards allowing them.
  const loaders =
    loader === 'neoforge' && minecraftVersion === legacyNeoForgeMinecraftVersion
      ? ['neoforge', 'forge']
      : [loader]
  const query = new URLSearchParams({
    loaders: JSON.stringify(loaders),
    game_versions: JSON.stringify([minecraftVersion]),
  })
  try {
    const body = await modrinthJson(
      `/project/${encodeURIComponent(slug)}/version?${query}`,
      AbortSignal.timeout(lookupTimeoutMs),
    )
    if (body === null) return false
    const types: readonly string[] = channelTypes[channel]
    return projectVersions
      .parse(body)
      .some((version) => types.includes(version.version_type))
  } catch (e) {
    console.warn(`Could not check ${slug} on Modrinth:`, e)
    return null
  }
}

/**
 * Mods with no build for the loader and Minecraft version. The image treats
 * each as fatal, so the server would restart forever. Pinned versions are the
 * user's call and are not checked.
 */
export const unavailableMods = async (
  mods: ModEntry[],
  loader: StandaloneModLoader,
  minecraftVersion: string,
): Promise<string[]> => {
  const missing = await Promise.all(
    mods.map(async (mod) => {
      const channel = channelOf(mod)
      if (!channel) return null
      const found = await hasBuild(mod.slug, channel, loader, minecraftVersion)
      return found === false ? mod.slug : null
    }),
  )
  return missing.filter((slug): slug is string => slug !== null)
}
