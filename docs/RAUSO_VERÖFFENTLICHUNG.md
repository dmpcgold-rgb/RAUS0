# RAUSO 3.0.7 – Veröffentlichung

Dieser Stand ist ein Release-Kandidat, noch keine öffentliche Version. Die Produktionsdatenbank wird beim Build nicht geändert. Der Paketname bleibt `at.rauso.app`; Debug-APKs sind nicht mit einem abweichenden Release-Zertifikat updatefähig.

## Dieser Stand
- Neue Treffen nur an öffentlichen Orten, keine Mitfahrvermittlung. Die zusätzliche Datenbankregel schützt nach dem Einspielen auch vor älteren App-Versionen. Bestehende Datensätze bleiben erhalten. Dating bleibt aus der Navigation entfernt und gehört nicht zum Startumfang.
- Profile, Einzel- und Gruppennachrichten sowie Treffen lassen sich melden. Die Meldungen sind für Mitglieder nicht lesbar; die Datenbank prüft, ob der Nutzer den gemeldeten Inhalt sehen darf.
- Blockierungen bleiben gespeichert. Nach der Migration kommen keine neuen Direktnachrichten oder Kontaktanfragen zwischen den beiden Konten an. Geteilte Gruppen bleiben getrennt davon zugänglich; Nachrichten selbst blockierter Personen blendet die App im offenen Gruppenchat aus.
- Konto-Löschanträge innerhalb der App und vorbereitete externe Seite unter `publishing/konto-loeschen.html`. Beides legt ausschließlich einen Antrag ab. Ein Löschantrag ist noch keine Löschung.
- Der automatische Kandidaten-Build liefert eine Test-APK und ein unsigniertes AAB. Für die manuelle Signierung siehe unten. Kein Workflow lädt zu Google Play hoch.

## Vor öffentlicher Freigabe
1. Additive Sicherheitsmigration **zuerst in einer isolierten RAUSO-Testdatenbank** mit referenzgleichem Schema ausrollen. Bestehende Berechtigungen müssen erhalten bleiben. Mit getrennten Testkonten Anmeldung, Treffen, Zusage, Einzel- und Gruppenchat, Meldung, Sperre und Löschantrag einschließlich Fehlern prüfen. Bestehende produktive Konten nicht für den Test löschen. Freigabe erst nach bestandenem Test.
2. Verantwortung für Moderation und Kindersicherheit festlegen. Ein berechtigter Betreiber prüft die nicht öffentlichen Tabellen `rauso_safety_reports` und `rauso_account_deletion_requests`. Vor dem Start Reaktionszeit, Umgang mit missbräuchlichen Meldungen, Eskalation, zulässige Aufbewahrung und tatsächliche Löschung inklusive Profilfotos, Nachrichten, Gruppen/Treffen, Auth-Sitzungen und Sicherungskopien dokumentieren und testen. Keine Zugangsdaten dafür im Client speichern. Eine Sperre gilt nicht als Notruf oder Intervention.
3. **RAUSO-Webseite**: Löschseite mit `config.js` auf einer nachweislich vom Betreiber kontrollierten HTTPS-Adresse veröffentlichen. Erforderliche Konfiguration: `window.RAUSO_DELETION = { supabaseUrl, publishableKey, supportEmail }`. Nur `sb_publishable_…`, nie einen Admin-Key. Verifizierten Support eintragen, CSP auf eigene Assets und genau das Supabase-Projekt begrenzen, keine Skripte oder Analysewerkzeuge Dritter auf der Seite. Erst nach realem Browser-Test als Löschlink in Play Console eintragen.
4. Öffentliche Datenschutzerklärung, Nutzungsbedingungen/Community-Regeln mit Zustimmung vor der Beitragserstellung sowie Kindersicherheitsstandards und Kontakt fertigstellen. Echte Betreiberidentität und zuständigen Support nicht durch Platzhalter ersetzen. Datenschutz- und Inhaltsangaben anhand des laufenden Systems ausfüllen: Auth/Registrierung, Profil und Geburtstag, Fotos, optionale Gerätestandorte, Chats, Treffen, Meldungen, Speicherfristen sowie OpenStreetMap/externe Dienste prüfen. Quellen: [Google Play: Nutzerdaten](https://support.google.com/googleplay/android-developer/answer/10144311), [Kontolöschung](https://support.google.com/googleplay/android-developer/answer/13327111), [Inhalte von Nutzern/Kindersicherheit](https://support.google.com/googleplay/android-developer/answer/18977446).
5. Store-Text, Original-Screenshots und App-Symbol als zu prüfende Veröffentlichungsunterlagen zusammenstellen. Store-Eintrag, Altersfreigabe, Zielgruppe, Testerzugang und Datensicherheit in der Play Console hinterlegen. Abhängig vom Konto kann ein [geschlossener Test mit 12 Testern für 14 Tage](https://support.google.com/googleplay/android-developer/answer/14151465) erforderlich sein. Keine öffentliche Freigabe ohne eigene Entscheidung.
6. Reales Android-/Samsung-Upgrade, App-Bundle, Karten und Offline-Fehler prüfen. Benachrichtigungen bei geöffneter App sind kein Hintergrund-Push; ohne verifizierten Test nicht im Store bewerben. Kinoprogramm ohne autorisierte Quelle nicht bewerben.

## Signierung
Manueller Workflow `RAUSO signiertes Play-Bundle` erzeugt ausschließlich ein GitHub-Artefakt. Für ein bestehendes Play-Paket das registrierte **Upload-Zertifikat** im Play-Konto prüfen, bei Erstveröffentlichung Upload-Schlüssel und Play App Signing bewusst einrichten. Der Upload-Key ist **nicht** das Installationszertifikat früherer APKs. Das geschützte GitHub-Environment `rauso-play-signing` braucht `RAUSO_UPLOAD_STORE_B64`, `RAUSO_UPLOAD_STORE_PASSWORD`, `RAUSO_UPLOAD_KEY_ALIAS`, `RAUSO_UPLOAD_KEY_PASSWORD` als Secrets und den bestätigten Zertifikatfingerabdruck `RAUSO_UPLOAD_CERT_SHA256` als Variable. Keystore niemals in Git oder Chat. Erst nach erfolgreicher Prüfung von Signatur und Fingerabdruck wird das AAB als Artefakt abgelegt.

## Lokale Prüfung
```sh
node scripts/check-ui.cjs
for test in tests/*.cjs; do node "$test"; done
npm --prefix scripts/db-test ci
node scripts/db-test/release-safety.cjs
```
Die SQL-Prüfung verwendet ausschließlich lokale synthetische Daten. Sie ersetzt nicht die isolierte Supabase- und Android-Abnahme.
