import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.3:8',
  releaseNotes: {
    en_US:
      'Shows what the server is running at a glance. The health check now names the loader, Minecraft version and Java (for example "Fabric 0.20.1 · Minecraft 1.21.8 · Java 21 · 3 mods"), and Get Server Info lists the loader, its build, the Minecraft version, Java, the mods and the modpack. In the Mod Loader action, Minecraft Version is now a list of the releases the chosen loader supports.',
    es_ES:
      'Muestra de un vistazo lo que ejecuta el servidor. La comprobación de estado ahora indica el cargador, la versión de Minecraft y Java (por ejemplo "Fabric 0.20.1 · Minecraft 1.21.8 · Java 21 · 3 mods"), y Get Server Info muestra el cargador, su compilación, la versión de Minecraft, Java, los mods y el modpack. En la acción Mod Loader, Minecraft Version es ahora una lista de las versiones que admite el cargador elegido.',
    de_DE:
      'Zeigt auf einen Blick, was der Server ausführt. Die Zustandsprüfung nennt jetzt Loader, Minecraft-Version und Java (zum Beispiel "Fabric 0.20.1 · Minecraft 1.21.8 · Java 21 · 3 mods"), und Get Server Info listet Loader, dessen Build, Minecraft-Version, Java, Mods und Modpack auf. In der Aktion Mod Loader ist Minecraft Version jetzt eine Liste der Versionen, die der gewählte Loader unterstützt.',
    pl_PL:
      'Pokazuje na pierwszy rzut oka, co uruchamia serwer. Kontrola stanu podaje teraz loader, wersję Minecrafta i Javę (na przykład "Fabric 0.20.1 · Minecraft 1.21.8 · Java 21 · 3 mods"), a Get Server Info wyświetla loader, jego kompilację, wersję Minecrafta, Javę, mody i modpack. W akcji Mod Loader pole Minecraft Version jest teraz listą wersji obsługiwanych przez wybrany loader.',
    fr_FR:
      'Montre d’un coup d’œil ce que le serveur exécute. Le contrôle de santé indique désormais le chargeur, la version de Minecraft et Java (par exemple « Fabric 0.20.1 · Minecraft 1.21.8 · Java 21 · 3 mods »), et Get Server Info affiche le chargeur, sa version, la version de Minecraft, Java, les mods et le modpack. Dans l’action Mod Loader, Minecraft Version est désormais une liste des versions prises en charge par le chargeur choisi.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
