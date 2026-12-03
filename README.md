# Morning Routine – 9 Moves PWA

Eine schlanke, offlinefähige Progressive Web App (PWA) für das iPhone: **9 Übungen à 60 Sekunden** mit **4 Sekunden Wechselpause** (9:32 Minuten gesamt).

## Die 9 Übungen
1. **Lymphatic Hops** – Locker auf den Fußballen federn, Arme entspannt ausschütteln
2. **Body Waves** – Nach vorn beugen, Arme zurück, dann wellenförmig aufrichten
3. **Trunk Twists** – Knie weich, Oberkörper drehen, Arme locker mitschwingen
4. **Arm Waves** – Arme im Wechsel weich über den Kopf heben und senken
5. **Dead Arms** – Aus der Hüfte drehen, Arme passiv pendeln lassen
6. **Golf Swings** – Hüfte und Ferse eindrehen, Arme diagonal nach oben schwingen
7. **Marches** – Auf der Stelle marschieren, Knie hoch und Arme weit öffnen
8. **Ballet Squats** – Breiter Stand, Armkreis über Kopf und tief in die Plié-Beuge
9. **Horseback Stance** – Tiefer, breiter Reiterstand, Hände vor der Brust

## Features
- **Keine Abhängigkeiten / kein Build-Schritt:** Reines HTML, CSS und ES-Module – sofort bereit für GitHub Pages.
- **Klare Posen-Illustrationen:** Jede Übung wird durch eine einheitliche 2-Phasen- bzw. Haltungs-Illustration im Dark-Morning-Stil mit Bewegungspfeilen dargestellt.
- **Sanfte Web-Audio-Töne & Sprachansage:** Resonanter Morgen-Gong, 3-2-1-Countdown-Töne sowie optionale eigene Sprachclips (MP3/M4A in `audio/`) oder englische System-Stimme als Fallback.
- **iPhone-optimiert:** Dark Morning Theme, Safe-Area-Support, Screen Wake Lock (Bildschirm bleibt während des Trainings an) und Offline-Cache via Service Worker.
- **Lokal gespeicherter Streak:** Fortschritt, Wochenübersicht (Mo–So) und Einstellungen bleiben lokal im Browser gespeichert.

## Auf GitHub Pages veröffentlichen (3 Schritte)
1. Dieses Projekt in dein GitHub-Repository pushen (z. B. auf den Branch `main`).
2. Auf GitHub im Repository **Settings → Pages** öffnen.
3. Unter **Build and deployment** als Source **Deploy from a branch** wählen, Branch `main` (`/ (root)`) auswählen und speichern.

Nach 1–2 Minuten ist die App unter `https://<dein-username>.github.io/<repo-name>/` erreichbar.

## Auf dem iPhone installieren
1. Die GitHub-Pages-URL in **Safari** öffnen.
2. Unten auf das **Teilen-Symbol** tippen.
3. **„Zum Home-Bildschirm“** auswählen und bestätigen.

Danach startet die App im Vollbildmodus ohne Safari-Leiste und funktioniert auch ohne Internetverbindung.

## Optional: Eigene Sprachclips (`audio/`) einbinden
Für eine besonders angenehme Stimme (statt System-TTS) kannst du 10 kurze `.mp3`- oder `.m4a`-Dateien in den Ordner `audio/` legen und in `exercises.js` `VOICE_CLIPS.enabled = true` setzen. Alle genauen Dateinamen und Text-Vorlagen findest du in [audio/README.md](./audio/README.md).

## Optional: Eigene Videos (MP4) einbinden
Standardmäßig zeigt die App die eingebauten Übungs-Illustrationen aus `images/` (ohne zusätzliche Netzwerk-Anfragen). Wenn du später eigene kurze Clips verwenden möchtest:
1. Lege die Videos z. B. im Ordner `media/` ab (z. B. `./media/01-hops.mp4`).
2. Trage den relativen Pfad in `exercises.js` beim jeweiligen Eintrag unter `video` ein (z. B. `video: './media/01-hops.mp4'`).
3. Erhöhe ggf. `CACHE_NAME` in `sw.js` (z. B. auf `morning-routine-v4`).
