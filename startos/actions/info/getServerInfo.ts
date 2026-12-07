import { serverProperties } from '../../fileModels/server.properties'
import { storeJson } from '../../fileModels/store.json'
import { i18n } from '../../i18n'
import { sdk } from '../../sdk'
import {
  javaName,
  loaderName,
  minecraftVersion,
  modpackName,
  readInstalled,
} from '../../serverStatus'

const row = (
  name: string,
  value: string,
  description: string | null = null,
) => ({
  name,
  description,
  type: 'single' as const,
  value,
  copyable: false,
  qr: false,
  launchable: false,
  masked: false,
})

export const getServerInfo = sdk.Action.withoutInput(
  'get-server-info',
  async () => ({
    name: i18n('Get Server Info'),
    description: i18n('Display current server configuration and settings'),
    warning: null,
    allowedStatuses: 'only-running',
    group: i18n('Info'),
    visibility: 'enabled',
  }),
  async () => {
    const props = await serverProperties.read().once()
    const store = await storeJson.read().once()

    if (!props || !store) {
      return {
        version: '1',
        title: i18n('Error'),
        message: i18n('Configuration not found'),
        result: null,
      }
    }

    const installed = await readInstalled(store)
    const isModded = store.modLoader !== 'vanilla'
    const isModpack = store.modLoader === 'modpack'
    const loaderBuild =
      installed.loaderBuild ?? (isModpack ? undefined : store.loaderVersion)
    // NeoForge also accepts the floating selectors "latest" and "beta".
    const pinned =
      !isModpack &&
      !!store.loaderVersion &&
      !(
        store.modLoader === 'neoforge' &&
        ['latest', 'beta'].includes(store.loaderVersion.toLowerCase())
      )

    const engineRows = [
      row(i18n('Mod Loader'), loaderName(store.modLoader)),
      ...(isModpack
        ? [
            row(i18n('Modpack'), modpackName(store, installed)),
            ...(installed.loader
              ? [row(i18n('Pack Loader'), loaderName(installed.loader))]
              : []),
          ]
        : []),
      row(
        i18n('Minecraft Version'),
        minecraftVersion(store, installed) ?? i18n('Not installed yet'),
      ),
      ...(isModded
        ? [
            row(
              i18n('Loader Build'),
              loaderBuild ?? i18n('Not installed yet'),
              isModpack
                ? i18n('Set by the modpack.')
                : pinned
                  ? i18n('Pinned in the Mod Loader action.')
                  : i18n(
                      'The newest build when the server last started. Pin it in the Mod Loader action to keep it.',
                    ),
            ),
          ]
        : []),
      row(i18n('Java'), javaName(store)),
      ...(isModded && !isModpack
        ? [
            row(
              i18n('Mods'),
              store.mods.length
                ? store.mods
                    .map((m) =>
                      m.version ? `${m.slug} (${m.version})` : m.slug,
                    )
                    .join(', ')
                : i18n('None'),
            ),
          ]
        : []),
    ]

    return {
      version: '1',
      title: i18n('Server Configuration'),
      message: null,
      result: {
        type: 'group',
        value: [
          ...engineRows,
          {
            name: i18n('Game Mode'),
            description: null,
            type: 'single' as const,
            value: props.gamemode,
            copyable: false,
            qr: false,
            launchable: false,
            masked: false,
          },
          {
            name: i18n('Difficulty'),
            description: null,
            type: 'single' as const,
            value: props.difficulty,
            copyable: false,
            qr: false,
            launchable: false,
            masked: false,
          },
          {
            name: i18n('Memory Allocation'),
            description: null,
            type: 'single' as const,
            value: `${store.memory.initial} to ${store.memory.maximum}`,
            copyable: false,
            qr: false,
            launchable: false,
            masked: false,
          },
          {
            name: i18n('Message of the Day'),
            description: null,
            type: 'single' as const,
            value: props.motd,
            copyable: false,
            qr: false,
            launchable: false,
            masked: false,
          },
          {
            name: i18n('Max Players'),
            description: null,
            type: 'single' as const,
            value: props['max-players'].toString(),
            copyable: false,
            qr: false,
            launchable: false,
            masked: false,
          },
          {
            name: i18n('Whitelist Enabled'),
            description: null,
            type: 'single' as const,
            value: props['white-list'] ? i18n('Yes') : i18n('No'),
            copyable: false,
            qr: false,
            launchable: false,
            masked: false,
          },
          {
            name: i18n('Username'),
            description: i18n(
              'Access the Web Admin UI through the "Web Admin" interface in StartOS.',
            ),
            type: 'single' as const,
            value: store.webAdminUsername,
            copyable: true,
            qr: false,
            launchable: false,
            masked: false,
          },
        ],
      },
    }
  },
)
