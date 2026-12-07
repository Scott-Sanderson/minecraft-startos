import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.3:9',
  releaseNotes: {
    en_US:
      'Shows startup progress and adds a Log Health check. While the server starts, the Minecraft Server check now shows how far it has got (installing the loader, loading mods, preparing the world) instead of a bare spinner. The new Log Health check flags crashes, running out of memory, disk or save errors, repeated errors and lag, quotes the log line that triggered it, and sends a notification for crashes, memory and disk problems.',
    es_ES:
      'Muestra el progreso del arranque y añade la comprobación Log Health. Mientras el servidor arranca, la comprobación Minecraft Server muestra ahora cuánto ha avanzado (instalación del cargador, carga de mods, preparación del mundo) en lugar de solo un indicador giratorio. La nueva comprobación Log Health señala bloqueos, falta de memoria, errores de disco o de guardado, errores repetidos y retrasos, cita la línea del registro que la activó y envía una notificación en caso de bloqueos y problemas de memoria o de disco.',
    de_DE:
      'Zeigt den Startfortschritt und fügt die Prüfung Log Health hinzu. Während der Server startet, zeigt die Prüfung Minecraft Server jetzt, wie weit er ist (Loader-Installation, Laden der Mods, Vorbereitung der Welt), statt nur eines Ladekreises. Die neue Prüfung Log Health meldet Abstürze, Speichermangel, Festplatten- oder Speicherfehler, wiederholte Fehler und Verzögerungen, zitiert die auslösende Logzeile und sendet bei Abstürzen sowie Speicher- und Festplattenproblemen eine Benachrichtigung.',
    pl_PL:
      'Pokazuje postęp uruchamiania i dodaje kontrolę Log Health. Podczas uruchamiania serwera kontrola Minecraft Server pokazuje teraz, jak daleko zaszedł (instalacja loadera, ładowanie modów, przygotowanie świata), zamiast samego wskaźnika ładowania. Nowa kontrola Log Health zgłasza awarie, brak pamięci, błędy dysku lub zapisu, powtarzające się błędy i opóźnienia, cytuje linię dziennika, która ją wywołała, i wysyła powiadomienie o awariach oraz problemach z pamięcią lub dyskiem.',
    fr_FR:
      'Affiche la progression du démarrage et ajoute le contrôle Log Health. Pendant le démarrage du serveur, le contrôle Minecraft Server indique désormais où il en est (installation du chargeur, chargement des mods, préparation du monde) au lieu d’un simple indicateur de chargement. Le nouveau contrôle Log Health signale les plantages, le manque de mémoire, les erreurs de disque ou de sauvegarde, les erreurs répétées et les ralentissements, cite la ligne du journal qui l’a déclenché et envoie une notification pour les plantages et les problèmes de mémoire ou de disque.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
