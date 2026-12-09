import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.4:0',
  releaseNotes: {
    en_US:
      'Updated the vanilla server to Minecraft 26.4, the Deep Freeze drop: Ice Caves, the Frostbite mob, and new brick and calcite blocks. Players need a 26.4 client to join, and a world opened in 26.4 cannot go back to 26.3, so take a backup before updating. Modded servers keep their chosen Minecraft version, and the Mod Loader action still suggests 26.3 until NeoForge has a stable 26.4 build. Full notes: https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4',
    es_ES:
      'El servidor vanilla se actualiza a Minecraft 26.4, la actualización Deep Freeze: Ice Caves, la criatura Frostbite y nuevos bloques de ladrillo y calcita. Los jugadores necesitan un cliente 26.4 para unirse, y un mundo abierto en 26.4 no puede volver a 26.3, así que haz una copia de seguridad antes de actualizar. Los servidores con mods conservan la versión de Minecraft elegida, y la acción Mod Loader sigue sugiriendo 26.3 hasta que NeoForge tenga una versión estable para 26.4. Notas completas: https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4',
    de_DE:
      'Der Vanilla-Server wurde auf Minecraft 26.4 aktualisiert, das Deep-Freeze-Update: Ice Caves, der Mob Frostbite sowie neue Ziegel- und Calcit-Blöcke. Spieler brauchen einen 26.4-Client, um beizutreten, und eine in 26.4 geöffnete Welt kann nicht zu 26.3 zurück; erstelle daher vor dem Update ein Backup. Server mit Mods behalten ihre gewählte Minecraft-Version, und die Aktion Mod Loader schlägt weiterhin 26.3 vor, bis NeoForge einen stabilen Build für 26.4 hat. Vollständige Hinweise: https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4',
    pl_PL:
      'Serwer vanilla zaktualizowano do Minecrafta 26.4, aktualizacji Deep Freeze: Ice Caves, mob Frostbite oraz nowe bloki z cegieł i kalcytu. Gracze potrzebują klienta 26.4, aby dołączyć, a świata otwartego w 26.4 nie można przywrócić do 26.3, więc przed aktualizacją wykonaj kopię zapasową. Serwery z modami zachowują wybraną wersję Minecrafta, a akcja Mod Loader nadal proponuje 26.3, dopóki NeoForge nie wyda stabilnej wersji dla 26.4. Pełne informacje: https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4',
    fr_FR:
      'Le serveur vanilla passe à Minecraft 26.4, la mise à jour Deep Freeze : Ice Caves, la créature Frostbite et de nouveaux blocs de briques et de calcite. Les joueurs ont besoin d’un client 26.4 pour se connecter, et un monde ouvert en 26.4 ne peut pas revenir à 26.3 : faites une sauvegarde avant la mise à jour. Les serveurs moddés conservent la version de Minecraft choisie, et l’action Mod Loader propose toujours 26.3 tant que NeoForge n’a pas de version stable pour 26.4. Notes complètes : https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
