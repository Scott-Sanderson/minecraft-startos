import { z } from '@start9labs/start-sdk'
import type { ModEntry, StandaloneModLoader } from './fileModels/store.json'
import { modrinthJson } from './modpacks'

// The image's installer (mc-image-helper's modrinth command) refuses to start
// when a listed project can't be resolved, so the server would restart
// forever. These lookups mirror how it resolves each entry; recheck them
// against its resolver when the image is bumped.

const lookupTimeoutMs = 5_000

const projects = z.array(
  z.object({ id: z.string(), slug: z.string(), project_type: z.string() }),
)
const projectVersions = z.array(
  z.object({
    version_number: z.string(),
    name: z.string(),
    version_type: z.string(),
  }),
)

// The version types the installer accepts for each channel.
const channelTypes: Record<string, readonly string[]> = {
  release: ['release'],
  beta: ['release', 'beta'],
  alpha: ['release', 'beta', 'alpha'],
}

// The installer reads an 8-character alphanumeric pin as a version ID.
const isVersionId = (pin: string) => /^[a-zA-Z0-9]{8}$/.test(pin)

export type UnavailableMods = {
  /** No such project on Modrinth, or a project that is not a mod. */
  notMods: string[]
  /** No build for the loader and Minecraft version on the mod's channel or pin. */
  noBuild: string[]
}

const lookup = (path: string) =>
  modrinthJson(path, AbortSignal.timeout(lookupTimeoutMs))

const versionsFor = async (
  slug: string,
  loaders: string[],
  minecraftVersion: string,
) => {
  const query = new URLSearchParams({
    loaders: JSON.stringify(loaders),
    game_versions: JSON.stringify([minecraftVersion]),
  })
  const body = await lookup(
    `/project/${encodeURIComponent(slug)}/version?${query}`,
  )
  return body === null ? [] : projectVersions.parse(body)
}

const hasBuild = async (
  mod: ModEntry,
  loader: StandaloneModLoader,
  minecraftVersion: string,
): Promise<boolean> => {
  // A version ID pin is installed as given, without a Minecraft version check.
  if (mod.version && isVersionId(mod.version)) {
    return (
      (await lookup(`/version/${encodeURIComponent(mod.version)}`)) !== null
    )
  }
  // NeoForge falls back to Forge builds only when there are no NeoForge ones.
  let versions = await versionsFor(mod.slug, [loader], minecraftVersion)
  if (!versions.length && loader === 'neoforge') {
    versions = await versionsFor(mod.slug, ['forge'], minecraftVersion)
  }
  const types = channelTypes[mod.version ?? 'release']
  return types
    ? versions.some((v) => types.includes(v.version_type))
    : versions.some(
        (v) => v.version_number === mod.version || v.name === mod.version,
      )
}

/**
 * Mods the installer could not resolve for this loader and Minecraft version.
 * Returns null when Modrinth can't answer, so an outage never blocks a save;
 * if only the build lookups fail, names already known to be wrong are kept.
 */
export const unavailableMods = async (
  mods: ModEntry[],
  loader: StandaloneModLoader,
  minecraftVersion: string,
): Promise<UnavailableMods | null> => {
  if (!mods.length) return { notMods: [], noBuild: [] }
  let found: z.infer<typeof projects>
  try {
    found = projects.parse(
      await lookup(
        `/projects?${new URLSearchParams({ ids: JSON.stringify(mods.map((m) => m.slug)) })}`,
      ),
    )
  } catch (e) {
    console.warn('Could not look up mods on Modrinth:', e)
    return null
  }
  // The installer matches names exactly; "Clumps" fails where "clumps" works.
  const project = (slug: string) =>
    found.find((p) => p.id === slug || p.slug === slug)
  const notMods = mods
    .filter((mod) => project(mod.slug)?.project_type !== 'mod')
    .map((mod) => mod.slug)
  try {
    const checks = await Promise.all(
      mods
        .filter((mod) => !notMods.includes(mod.slug))
        .map(async (mod) =>
          (await hasBuild(mod, loader, minecraftVersion)) ? null : mod.slug,
        ),
    )
    return {
      notMods,
      noBuild: checks.filter((slug): slug is string => slug !== null),
    }
  } catch (e) {
    // Names already known to be wrong are still reported.
    console.warn('Could not check mod builds on Modrinth:', e)
    return { notMods, noBuild: [] }
  }
}
