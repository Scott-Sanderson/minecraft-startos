import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.3:8',
  releaseNotes: {
    en_US:
      'The Minecraft Server health check and Get Server Info show the installed loader and Minecraft versions and the Java runtime. Mod Loader suggests stable Minecraft releases and still lets you enter a version manually.',
    es_ES:
      'La comprobación de estado del servidor y Get Server Info muestran las versiones instaladas del cargador y de Minecraft, y la versión de Java. Mod Loader sugiere versiones estables de Minecraft y también permite introducir una versión manualmente.',
    de_DE:
      'Die Zustandsprüfung des Minecraft-Servers und Get Server Info zeigen die installierten Versionen von Loader und Minecraft sowie die Java-Version an. Mod Loader schlägt stabile Minecraft-Versionen vor und erlaubt auch die manuelle Eingabe.',
    pl_PL:
      'Kontrola stanu serwera i Get Server Info pokazują zainstalowane wersje loadera i Minecrafta oraz wersję Javy. Mod Loader podpowiada stabilne wydania Minecrafta i nadal pozwala wpisać wersję ręcznie.',
    fr_FR:
      'Le contrôle de santé du serveur et Get Server Info affichent les versions installées du chargeur et de Minecraft, ainsi que la version de Java. Mod Loader propose des versions stables de Minecraft et permet toujours de saisir une version manuellement.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
