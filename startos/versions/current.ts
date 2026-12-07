import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.3:5',
  releaseNotes: {
    en_US:
      'Modded servers now update their downloaded Java (8, 17, or 21) to the newest Temurin build on start, so a Java downloaded earlier receives security fixes, including the Java4Shell fix. If the update cannot be downloaded, the server starts on the Java it already has.',
    es_ES:
      'Los servidores con mods ahora actualizan al iniciar el Java descargado (8, 17 o 21) a la compilación más reciente de Temurin, de modo que un Java descargado anteriormente recibe las correcciones de seguridad, incluida la de Java4Shell. Si la actualización no se puede descargar, el servidor se inicia con el Java que ya tiene.',
    de_DE:
      'Modded-Server aktualisieren ihr heruntergeladenes Java (8, 17 oder 21) jetzt beim Start auf den neuesten Temurin-Build, sodass ein früher heruntergeladenes Java Sicherheitskorrekturen erhält, einschließlich der Korrektur für Java4Shell. Kann das Update nicht heruntergeladen werden, startet der Server mit dem bereits vorhandenen Java.',
    pl_PL:
      'Serwery z modami aktualizują teraz przy starcie pobraną Javę (8, 17 lub 21) do najnowszej kompilacji Temurin, dzięki czemu wcześniej pobrana Java otrzymuje poprawki bezpieczeństwa, w tym poprawkę Java4Shell. Jeśli aktualizacji nie da się pobrać, serwer uruchamia się na już posiadanej Javie.',
    fr_FR:
      'Les serveurs moddés mettent désormais à jour au démarrage le Java téléchargé (8, 17 ou 21) vers la dernière version de Temurin, afin qu’un Java téléchargé auparavant reçoive les correctifs de sécurité, y compris celui de Java4Shell. Si la mise à jour ne peut pas être téléchargée, le serveur démarre avec le Java dont il dispose déjà.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
