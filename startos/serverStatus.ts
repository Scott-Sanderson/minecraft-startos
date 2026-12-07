import { readFile } from 'node:fs/promises'
import {
  bundledJavaVersion,
  type StoreConfig,
  uploadedModpackPath,
  vanillaVersion,
} from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'

// What the server is actually running, as the image recorded it on its last
// install: the store says what was asked for, these say which builds a
// "newest" request or a modpack resolved to. Manifests of loaders used
// before stay on the volume, so read only the active loader's, and only
// trust it when it matches the configured Minecraft version.
export type Installed = {
  minecraftVersion?: string
  loader?: 'fabric' | 'neoforge' | 'forge' | 'quilt'
  loaderBuild?: string
  modpackSlug?: string
}

const readManifest = async (name: string): Promise<any> => {
  try {
    return JSON.parse(
      await readFile(sdk.volumes.main.subpath(name), 'utf8'),
    ) as unknown
  } catch {
    return null
  }
}

const str = (v: unknown): string | undefined =>
  typeof v === 'string' && v ? v : undefined

export const readInstalled = async (store: StoreConfig): Promise<Installed> => {
  if (store.modLoader === 'fabric') {
    const origin = (await readManifest('.fabric-manifest.json'))?.origin
    const game = str(origin?.game)
    return game === store.modMinecraftVersion
      ? {
          minecraftVersion: game,
          loader: 'fabric',
          loaderBuild: str(origin?.loader),
        }
      : {}
  }
  if (store.modLoader === 'neoforge') {
    const manifest = await readManifest('.neoforge-manifest.json')
    const game = str(manifest?.minecraftVersion)
    return game === store.modMinecraftVersion
      ? {
          minecraftVersion: game,
          loader: 'neoforge',
          loaderBuild: str(manifest?.forgeVersion),
        }
      : {}
  }
  if (store.modLoader === 'modpack') {
    const manifest = await readManifest('.modrinth-modpack-manifest.json')
    const deps = manifest?.dependencies ?? {}
    const loader = (
      [
        ['neoforge', 'neoforge'],
        ['fabric', 'fabric-loader'],
        ['forge', 'forge'],
        ['quilt', 'quilt-loader'],
      ] as const
    ).find(([, key]) => str(deps[key]))
    return {
      minecraftVersion: str(deps.minecraft),
      loader: loader?.[0],
      loaderBuild: loader ? str(deps[loader[1]]) : undefined,
      modpackSlug: str(manifest?.projectSlug),
    }
  }
  return {}
}

export const loaderName = (
  loader: StoreConfig['modLoader'] | NonNullable<Installed['loader']>,
): string =>
  ({
    vanilla: i18n('Vanilla'),
    neoforge: 'NeoForge',
    fabric: 'Fabric',
    forge: 'Forge',
    quilt: 'Quilt',
    modpack: i18n('Modrinth Modpack'),
  })[loader]

export const minecraftVersion = (
  store: StoreConfig,
  installed: Installed,
): string | undefined =>
  store.modLoader === 'vanilla'
    ? vanillaVersion
    : store.modLoader === 'modpack'
      ? installed.minecraftVersion
      : store.modMinecraftVersion

export const javaName = (store: StoreConfig): string =>
  `Java ${(store.modLoader === 'vanilla' ? bundledJavaVersion : store.javaVersion).slice(4)}`

export const modpackName = (store: StoreConfig, installed: Installed) =>
  installed.modpackSlug ??
  (store.modpack.source === uploadedModpackPath
    ? i18n('uploaded .mrpack')
    : store.modpack.source)

// One line for the health check, e.g.
//   Vanilla 26.3 · Java 25
//   Fabric 0.20.1 · Minecraft 1.21.8 · Java 21 · 3 mods
//   Modpack cobblemon-fabric · Fabric 0.16.14 · Minecraft 1.21.1 · Java 21
export const describeServer = (
  store: StoreConfig,
  installed: Installed,
): string => {
  const mc = minecraftVersion(store, installed)
  if (store.modLoader === 'vanilla') {
    return [`${loaderName('vanilla')} ${mc}`, javaName(store)].join(' · ')
  }

  const loader = installed.loader ?? store.modLoader
  const build =
    installed.loaderBuild ??
    (store.modLoader === 'modpack' ? undefined : store.loaderVersion)
  const parts = [
    store.modLoader === 'modpack'
      ? i18n('Modpack ${name}', { name: modpackName(store, installed) })
      : null,
    loader === 'modpack'
      ? null
      : [loaderName(loader), build].filter(Boolean).join(' '),
    mc ? `Minecraft ${mc}` : null,
    javaName(store),
    store.modLoader === 'modpack'
      ? null
      : store.mods.length === 1
        ? i18n('1 mod')
        : i18n('${count} mods', { count: store.mods.length }),
  ]
  return parts.filter(Boolean).join(' · ')
}
