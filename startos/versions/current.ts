import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.3:7',
  releaseNotes: {
    en_US:
      'Restarting or stopping the server while it is still starting up, for example by running Create World right after a change, now lets it finish loading and save the world instead of force-killing it after a minute. Slow-loading worlds also get more time to save on stop.',
    es_ES:
      'Reiniciar o detener el servidor mientras aún se está iniciando, por ejemplo al ejecutar Create World justo después de un cambio, ahora le permite terminar de cargar y guardar el mundo en lugar de forzar su cierre al cabo de un minuto. Los mundos que tardan en cargar también disponen de más tiempo para guardarse al detenerse.',
    de_DE:
      'Wird der Server neu gestartet oder gestoppt, während er noch startet – etwa durch Create World direkt nach einer Änderung –, darf er jetzt fertig laden und die Welt speichern, statt nach einer Minute zwangsweise beendet zu werden. Langsam ladende Welten erhalten beim Stoppen außerdem mehr Zeit zum Speichern.',
    pl_PL:
      'Ponowne uruchomienie lub zatrzymanie serwera, gdy jeszcze się uruchamia – na przykład przez wykonanie Create World tuż po zmianie – pozwala mu teraz dokończyć ładowanie i zapisać świat zamiast wymuszonego zakończenia po minucie. Wolno ładujące się światy mają też więcej czasu na zapis przy zatrzymaniu.',
    fr_FR:
      'Redémarrer ou arrêter le serveur pendant son démarrage, par exemple en lançant Create World juste après une modification, lui permet désormais de terminer le chargement et d’enregistrer le monde au lieu d’être arrêté de force au bout d’une minute. Les mondes lents à charger disposent aussi de plus de temps pour s’enregistrer à l’arrêt.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
