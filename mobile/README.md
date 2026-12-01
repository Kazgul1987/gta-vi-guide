# Leonida Mobile 4.11.0 (Android / iOS)

Separates mobiles Capacitor-8-Projekt. Die bestehende Web-/Desktop-App bleibt unverändert. Der Build übernimmt die gemeinsamen Guide-Daten (4.10.0 beim ersten Build), IDs und das Format `leonida-guide-v1` aus dem Repository. Kein Server nötig, Inhalte sind lokal im APK enthalten.

## Android-Test-APK
- Im Repository **Actions → Leonida Android APK** öffnen. Den erfolgreichen Lauf wählen und das Artefakt **Leonida-Mobile-4.11.0-debug** herunterladen, entpacken und die APK auf Android installieren. Debug-Build, noch kein Store-Release.
- Lokal mit Node 22+, Android Studio (Capacitor 8 / SDK 36) und JDK 21:
  `cd mobile`, `npm install`, `npm test`, `npm run android`, dann `npx cap open android` und in Android Studio Build APK(s). Unter Linux/macOS alternativ `npm run apk`.
- Die generierten nativen Plattformverzeichnisse werden nicht versioniert. Die eigenen Android-Java-Klassen liegen unter native/android und werden beim Plattform-Sync kopiert.
- Die Debug-Signatur ist nur für Tests. Für dauerhaft installierbare Updates einen eigenen privaten Signaturschlüssel verwenden und sicher aufbewahren. CI erzeugt einen temporären Debug-Schlüssel, sofern kein persistenter Schlüssel vorhanden ist; APKs aus verschiedenen Läufen können daher nicht übereinander installiert werden. Vor Deinstallation immer Backup exportieren.

## Google Drive Android (Testintegration)
1. Aus dem Build-Artefakt die Datei signing-report.txt öffnen und den SHA-1 der debug-Variante ablesen. Alternativ lokal `cd android` und `gradlew signingReport` (Windows: `gradlew.bat signingReport`).
2. In Google Cloud das vorhandene Projekt gta-vi-completion-guide auswählen. Einen **Android-OAuth-Client** mit Paketname `de.leonida.completionguide` und exakt dieser SHA-1 erstellen. Web- und Desktop-Client nicht verändern. Drive API und Testnutzer wie bisher.
3. Vor dem ersten Abgleich auf PC/Smartphone ein JSON-Backup sichern. In der Android-App Google Drive → Mit Google verbinden. Dasselbe Konto auswählen wie unter Windows und Zugriff auf den Appdatenordner erlauben.
4. Überprüfen, dass PC-Spielstand und Android-Spielstand gegenseitig übernommen werden. Der Merge-Journal-Code bleibt derselbe wie in der Web-App. Token nur im Speicher, nach App-Neustart ggf. erneut verbinden. Die App bindet lokale Daten an das zuerst gewählte Konto; keine Vermischung verschiedener Konten.
5. Native Google-Autorisierung ist implementiert, muss jedoch mit einem echten Android-APK und Konto getestet werden. Keine Client-Secrets im Projekt.

## Karte / Daten
- Originalkarte und einzelne Marker öffnen sich über den nativen Systembrowser (Android Custom Tabs / iOS SFSafariViewController). Anmeldung dort vornehmen. Keine Cookies oder Passwörter werden übertragen.
- Automatische Kartenfilterung, direkter MapGenie-Kontoabgleich und die Desktop-Bildgalerie sind mobil noch nicht implementiert. Fotos auf dem Originalmarker bleiben erreichbar. Mobile Häkchen werden über Drive an den PC übertragen, dort kann die bestehende MapGenie-Bridge ausstehende Funde senden.
- Für den ersten Fundortkatalog ohne Drive ein aktuelles JSON-Backup vom PC importieren. Backup-Export über den nativen Teilen-Dialog; die Datei an einem dauerhaften Ort speichern. Keine privaten Spielstände oder OAuth-Dateien in diesem Repository.

## iPhone
Auf einem Mac mit Xcode gemäß Capacitor-8-Anforderungen: `cd mobile`, `npm install`, `npm run ios`, `npx cap open ios`. Bundle-ID wie Android; Apple-Signing und TestFlight/Installation separat konfigurieren. Die gemeinsame Oberfläche, Offline-Daten, Systembrowser und JSON-Backup sind vorbereitet. Native Google-Drive-Autorisierung für iOS ist noch nicht implementiert. Keine IPA gebaut.

Quellen: https://capacitorjs.com/docs/v8/android · https://capacitorjs.com/docs/v8/apis/browser · https://developer.android.com/identity/authorization
