import { serverProperties } from '../../fileModels/server.properties'
import { storeJson } from '../../fileModels/store.json'
import { i18n } from '../../i18n'
import { sdk } from '../../sdk'
import {
  checkServerReady,
  javaName,
  loaderName,
  readServerStatus,
  type ServerStatus,
} from '../../serverStatus'
import { actionRow } from '../../utils'

const serverRows = (status: ServerStatus) => {
  const rows = [actionRow(i18n('Mod Loader'), loaderName(status.modLoader))]
  if (status.modLoader === 'modpack') {
    rows.push(
      actionRow(i18n('Modpack'), status.pack.name ?? i18n('Unavailable')),
    )
    if (status.pack.loader) {
      rows.push(actionRow(i18n('Pack Loader'), loaderName(status.pack.loader)))
    }
  }
  rows.push(
    actionRow(
      i18n('Minecraft Version'),
      status.minecraftVersion ?? i18n('Unavailable'),
    ),
  )
  if ('build' in status) {
    const descriptions = {
      modpack: i18n('Set by the modpack.'),
      pinned: i18n('Pinned in the Mod Loader action.'),
      floating: i18n(
        'Resolved on each start. Pin an exact build in the Mod Loader action to keep it.',
      ),
    }
    rows.push(
      actionRow(
        i18n('Loader Build'),
        status.build.installed ?? i18n('Unavailable'),
        descriptions[status.build.policy],
      ),
    )
  }
  rows.push(actionRow(i18n('Java'), javaName(status.javaVersion)))
  if ('configuredMods' in status) {
    const mods = status.configuredMods
      .map(({ slug, version }) => (version ? `${slug} (${version})` : slug))
      .join(', ')
    rows.push(actionRow(i18n('Configured Mods'), mods || i18n('None')))
  }
  return rows
}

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
  async ({ effects }) => {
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

    const ready = await checkServerReady(effects)
    const engineRows =
      ready.result === 'success'
        ? serverRows(await readServerStatus(store))
        : []
    return {
      version: '1',
      title: i18n('Server Configuration'),
      message: ready.result === 'success' ? null : (ready.message ?? null),
      result: {
        type: 'group',
        value: [
          ...engineRows,
          actionRow(i18n('Game Mode'), props.gamemode),
          actionRow(i18n('Difficulty'), props.difficulty),
          actionRow(
            i18n('Memory Allocation'),
            i18n('${initial} to ${maximum}', {
              initial: store.memory.initial,
              maximum: store.memory.maximum,
            }),
          ),
          actionRow(i18n('Message of the Day'), props.motd),
          actionRow(i18n('Max Players'), props['max-players'].toString()),
          actionRow(
            i18n('Whitelist Enabled'),
            props['white-list'] ? i18n('Yes') : i18n('No'),
          ),
          {
            ...actionRow(
              i18n('Username'),
              store.webAdminUsername,
              i18n(
                'Access the Web Admin UI through the "Web Admin" interface in StartOS.',
              ),
            ),
            copyable: true,
          },
        ],
      },
    }
  },
)
