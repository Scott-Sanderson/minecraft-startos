import { readFile } from 'node:fs/promises'
import { z, type T } from '@start9labs/start-sdk'
import {
  bundledJavaVersion,
  type JavaVersion,
  type ModLoader,
  type StandaloneModLoader,
  type StoreConfig,
  uploadedModpackPath,
  vanillaVersion,
} from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import { gamePort, rconPort } from './utils'

const nonEmptyString = z.string().min(1)
const forgeManifest = z
  .object({ minecraftVersion: nonEmptyString, forgeVersion: nonEmptyString })
  .transform(({ minecraftVersion, forgeVersion }) => ({
    minecraftVersion,
    loaderBuild: forgeVersion,
  }))
const loaderManifests = {
  fabric: z
    .object({
      origin: z.object({ game: nonEmptyString, loader: nonEmptyString }),
    })
    .transform(({ origin }) => ({
      minecraftVersion: origin.game,
      loaderBuild: origin.loader,
    })),
  neoforge: forgeManifest,
  forge: forgeManifest,
  quilt: z
    .object({ minecraftVersion: nonEmptyString, loaderVersion: nonEmptyString })
    .transform(({ minecraftVersion, loaderVersion }) => ({
      minecraftVersion,
      loaderBuild: loaderVersion,
    })),
}
const modpackManifest = z.object({ projectSlug: nonEmptyString.nullish() })

type InstalledLoader = keyof typeof loaderManifests
type LoaderBuild = {
  installed?: string
  policy: 'modpack' | 'pinned' | 'floating'
}

export type ServerStatus = {
  minecraftVersion?: string
  javaVersion: JavaVersion
} & (
  | { modLoader: 'vanilla'; minecraftVersion: string }
  | {
      modLoader: 'modpack'
      pack: { name?: string; loader?: InstalledLoader }
      build: LoaderBuild
    }
  | {
      modLoader: StandaloneModLoader
      build: LoaderBuild
      configuredMods: StoreConfig['mods']
    }
)

const readVolumeText = (name: string) =>
  readFile(sdk.volumes.main.subpath(name), 'utf8').catch(() => undefined)

const readManifest = async (name: string): Promise<unknown> => {
  try {
    return JSON.parse((await readVolumeText(name)) ?? 'null')
  } catch {
    return undefined
  }
}

const readInstallation = async (loader: InstalledLoader) =>
  loaderManifests[loader].safeParse(
    await readManifest(`.${loader}-manifest.json`),
  ).data

// The Modrinth manifest records dependencies, not the selected loader.
const readPackLoader = async (): Promise<InstalledLoader | undefined> => {
  const results = await readVolumeText('.install-modrinth.env')
  const loader = /^TYPE="([A-Z]+)"$/m.exec(results ?? '')?.[1].toLowerCase()
  return loader && Object.hasOwn(loaderManifests, loader)
    ? (loader as InstalledLoader)
    : undefined
}

const isPinned = (loader: StandaloneModLoader, version?: string): boolean => {
  const selector = version?.trim().toLowerCase()
  return Boolean(
    selector &&
      selector !== 'latest' &&
      !(loader === 'neoforge' && selector === 'beta'),
  )
}

export const checkServerReady = async (effects: T.Effects) => {
  const successMessage = i18n('Minecraft server is ready')
  const game = await sdk.healthCheck.checkPortListening(effects, gamePort, {
    successMessage,
    errorMessage: i18n('Minecraft server is not ready'),
  })
  if (game.result !== 'success') return game

  return sdk.healthCheck.checkPortListening(effects, rconPort, {
    successMessage,
    errorMessage: i18n('Minecraft server is ready, waiting for RCON'),
  })
}

// Callers must check readiness before reading the active installer's manifest.
export const readServerStatus = async (
  store: StoreConfig,
): Promise<ServerStatus> => {
  const { modLoader, javaVersion } = store
  if (modLoader === 'vanilla') {
    return {
      modLoader,
      javaVersion: bundledJavaVersion,
      minecraftVersion: vanillaVersion,
    }
  }

  if (modLoader === 'modpack') {
    const [loader, manifest] = await Promise.all([
      readPackLoader(),
      readManifest('.modrinth-modpack-manifest.json'),
    ])
    const installed = loader ? await readInstallation(loader) : undefined
    // Status never repeats the configured download URL.
    const packName = modpackManifest.safeParse(manifest).data?.projectSlug
    return {
      modLoader,
      javaVersion,
      minecraftVersion: installed?.minecraftVersion,
      pack: {
        loader,
        name:
          store.modpack.source === uploadedModpackPath
            ? i18n('uploaded .mrpack')
            : (packName ?? undefined),
      },
      build: { installed: installed?.loaderBuild, policy: 'modpack' },
    }
  }

  const installed = await readInstallation(modLoader)
  return {
    modLoader,
    javaVersion,
    minecraftVersion: installed?.minecraftVersion,
    build: {
      installed: installed?.loaderBuild,
      policy: isPinned(modLoader, store.loaderVersion) ? 'pinned' : 'floating',
    },
    configuredMods: store.mods,
  }
}

export const loaderName = (loader: ModLoader | InstalledLoader): string =>
  ({
    vanilla: i18n('Vanilla'),
    neoforge: 'NeoForge',
    fabric: 'Fabric',
    forge: 'Forge',
    quilt: 'Quilt',
    modpack: i18n('Modrinth Modpack'),
  })[loader]

export const javaName = (version: JavaVersion): string =>
  i18n('Java ${version}', { version: version.slice(4) })

export const describeServer = (status: ServerStatus): string => {
  const java = javaName(status.javaVersion)
  if (status.modLoader === 'vanilla') {
    return `${loaderName(status.modLoader)} ${status.minecraftVersion} · ${java}`
  }

  const parts: string[] = []
  const loader =
    status.modLoader === 'modpack' ? status.pack.loader : status.modLoader
  if (status.modLoader === 'modpack') {
    parts.push(
      status.pack.name
        ? i18n('Modpack ${name}', { name: status.pack.name })
        : loaderName(status.modLoader),
    )
  }
  if (loader) {
    parts.push(
      [loaderName(loader), status.build.installed].filter(Boolean).join(' '),
    )
  }
  if (status.minecraftVersion) {
    parts.push(
      i18n('Minecraft ${version}', { version: status.minecraftVersion }),
    )
  }
  parts.push(java)
  if ('configuredMods' in status) {
    const count = status.configuredMods.length
    parts.push(
      count === 1
        ? i18n('1 configured mod')
        : i18n('${count} configured mods', { count }),
    )
  }
  return parts.join(' · ')
}
