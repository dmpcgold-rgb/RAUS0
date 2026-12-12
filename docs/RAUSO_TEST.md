# RAUSO TEST · lokale Abnahme

**Nur mit Testkonten verwenden.** Diese Variante ist als „RAUSO TEST“ erkennbar, hat das eigene Paket `at.rauso.app.staging` und wird neben RAUSO installiert. Nichts deinstallieren. Das alte Test-APK aus dem Release-Kandidaten vom 12. Dezember 2026 nutzt dagegen die echte App-ID und den Live-Endpunkt und darf nicht für Meldungen, Blockierungen oder Löschtests genutzt werden.

Der Testclient erreicht ausschließlich die lokale Supabase-API auf `127.0.0.1:54321`; WebView-Ressourcen sind separat eingeschränkt. Android erlaubt unverschlüsseltes Test-HTTP nur für diesen lokalen Host. Test-App und Live-App haben getrennte Ablage, getrennte Anmelde-Links und getrennte Backends. Die Test-App ist zum Verifizieren über ADB vorgesehen, kein Update für Endnutzer und kein Store-Upload.

## Lokalen Test starten

1. Supabase CLI 3.6.0 und Docker verwenden. In einem **neuen temporären Verzeichnis** `supabase init` ausführen. Kein `link`, keine Produktionskopie und keine Produktionszugänge verwenden.
2. `scripts/staging/minimal-legacy-schema.sql` als `supabase/migrations/20260101000000_fixture_only.sql` und die Migration `20261212181456_rauso_release_safety.sql` in dasselbe lokale Verzeichnis kopieren. `supabase start` starten. Dies ist ein isoliertes, bewusst kleines Prüfschema, kein Ersatz für die spätere vollständige Online-Abnahme.
3. Im RAUSO-Checkout `RAUSO_STAGE_PUBLIC_KEY` auf den **lokalen** öffentlichen Schlüssel aus `supabase status -o json` setzen, `node scripts/prepare-rauso-staging.cjs` und `gradle :app:assembleStaging` ausführen. Niemals den Service-Schlüssel in die App übernehmen.
4. Über USB oder am Emulator `adb reverse tcp:54321 tcp:54321` und `adb install app/build/outputs/apk/staging/app-staging.apk` ausführen. Die App mit „RAUSO TEST“ starten. Ohne lokalen Server stehen keine Funktionen zur Verfügung, die eine Anmeldung benötigen.
5. Mit ausschließlich erfundenen Testkonten arbeiten. Für lokale E-Mail-Callbacks `rauso-staging://auth/callback` in der lokalen Supabase-Konfiguration freigeben. Standortabfrage, externe Weiterleitung, Android-Teilen und Notrufwahl bleiben im Testbuild deaktiviert.
6. Nur die eigene Testinstanz mit `supabase stop --no-backup` beenden. Im SQLite-/Postgres-Test gezählte Löschanfragen beweisen noch keine tatsächliche Kontolöschung. Abläufe für Datenlöschung, Token-Entzug und Wiederherstellungstests sind separate Abnahmekriterien.
