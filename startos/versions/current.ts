import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.3:10',
  releaseNotes: {
    en_US:
      'Adds a Popular Mods checklist to Mod Loader. For NeoForge and Fabric, tick from the most-downloaded server mods on Modrinth for your Minecraft version, each marked server only, players can add it, or players install too. Library mods are left out because they download with the mods that need them. Any other mod still goes under Other Mods, by the last part of its modrinth.com address.',
    es_ES:
      'Añade una lista de Mods populares a Mod Loader. Para NeoForge y Fabric, marca entre los mods de servidor más descargados de Modrinth para tu versión de Minecraft, cada uno indicado como solo servidor o también para los jugadores. Cualquier otro mod se sigue añadiendo en Otros mods, con la última parte de su dirección en modrinth.com.',
    de_DE:
      'Fügt Mod Loader eine Liste beliebter Mods hinzu. Für NeoForge und Fabric wählst du aus den meistgeladenen Server-Mods auf Modrinth für deine Minecraft-Version, jeweils als nur Server oder auch für Spieler gekennzeichnet. Jeder andere Mod kommt weiterhin unter Weitere Mods, mit dem letzten Teil seiner Adresse auf modrinth.com.',
    pl_PL:
      'Dodaje do Mod Loader listę popularnych modów. Dla NeoForge i Fabric zaznacz spośród najczęściej pobieranych modów serwerowych z Modrinth dla swojej wersji Minecrafta, oznaczonych jako tylko serwer lub także dla graczy. Każdy inny mod nadal dodajesz w sekcji Inne mody, podając ostatnią część jego adresu na modrinth.com.',
    fr_FR:
      'Ajoute une liste de mods populaires à Mod Loader. Pour NeoForge et Fabric, cochez parmi les mods serveur les plus téléchargés de Modrinth pour votre version de Minecraft, chacun indiqué serveur seul ou aussi pour les joueurs. Tout autre mod s’ajoute toujours dans Autres mods, avec la dernière partie de son adresse sur modrinth.com.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
