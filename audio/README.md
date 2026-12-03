# Eigene Sprachansagen (`./audio/`)

Hier kannst du 10 kurze **MP3- oder M4A-Clips** (z. B. mit einer angenehmen KI-Stimme wie ElevenLabs/OpenAI TTS erzeugt oder direkt mit der iPhone-App *Sprachmemos* als `.m4a` aufgenommen) ablegen. Solange `VOICE_CLIPS.enabled` auf `false` steht, nutzt die App automatisch die englische System-Stimme als Fallback.

## 1. Benötigte Dateinamen
Verwende exakt diese 10 Namen (entweder alle als `.mp3` oder alle als `.m4a`):

1. `01-lymphatic-hops.mp3` *(oder `.m4a`)*
2. `02-body-waves.mp3`
3. `03-trunk-twists.mp3`
4. `04-arm-waves.mp3`
5. `05-dead-arms.mp3`
6. `06-golf-swings.mp3`
7. `07-marches.mp3`
8. `08-ballet-squats.mp3`
9. `09-horseback-stance.mp3`
10. `10-complete.mp3` *(Ansage am Ende der Routine)*

## 2. Text-Vorlagen (kurz & ruhig, ca. 1,5–2,5 Sekunden)
Damit jede Ansage bequem in die 4-Sekunden-Pause passt, halte die Clips schön knapp:

| Datei | Vorschlag (Deutsch, ruhig) | Vorschlag (Englisch) |
| :--- | :--- | :--- |
| `01-lymphatic-hops` | „Lymphatic Hops – locker federn.“ | „Lymphatic Hops.“ |
| `02-body-waves` | „Body Waves – wellenförmig aufrichten.“ | „Next: Body Waves.“ |
| `03-trunk-twists` | „Trunk Twists – Rumpf locker drehen.“ | „Next: Trunk Twists.“ |
| `04-arm-waves` | „Arm Waves – Arme im Wechsel heben.“ | „Next: Arm Waves.“ |
| `05-dead-arms` | „Dead Arms – Arme passiv pendeln.“ | „Next: Dead Arms.“ |
| `06-golf-swings` | „Golf Swings – diagonal schwingen.“ | „Next: Golf Swings.“ |
| `07-marches` | „Marches – Knie hoch, Arme weit.“ | „Next: Marches.“ |
| `08-ballet-squats` | „Ballet Squats – tief in die Beuge.“ | „Next: Ballet Squats.“ |
| `09-horseback-stance` | „Horseback Stance – tief halten.“ | „Last move: Horseback Stance.“ |
| `10-complete` | „Geschafft. Guten Start in den Tag!“ | „Well done. Have a great morning.“ |

## 3. Aktivieren (2 Zeilen in `exercises.js`)
Öffne `../exercises.js` und stelle oben in `VOICE_CLIPS` um:

```js
export const VOICE_CLIPS = {
  enabled: true,
  basePath: './audio',
  format: 'mp3', // oder 'm4a' für iPhone-Sprachmemos
  completeFile: '10-complete',
};
```

*(Optional: Wenn die Clips auch ohne vorheriges Training direkt ab dem allerersten Offline-Start im Cache liegen sollen, entferne in `../sw.js` die Kommentarzeichen bei den `./audio/...`-Zeilen und erhöhe `CACHE_NAME`.)*
