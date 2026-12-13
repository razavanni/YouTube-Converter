<div align="center">

# 🎵 YouTube → MP3

**Links reinwerfen, zurücklehnen, MP3s bekommen.**

Eine schlanke Angular-App mit Warteschlange: beliebig viele YouTube-Links einfügen, bis zu 3 gleichzeitig werden konvertiert und automatisch heruntergeladen.

![Angular](https://img.shields.io/badge/Angular-21-DD0031?logo=angular&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-5FA04E?logo=nodedotjs&logoColor=white)
![yt-dlp](https://img.shields.io/badge/powered_by-yt--dlp-FF0000?logo=youtube&logoColor=white)

<img src="docs/screenshot.jpg" alt="Screenshot der App mit Warteschlange" width="640">

</div>

---

## ✨ Features

- 🎬 **Eigene Videos:** über **Videos wählen** oder per Drag & Drop Videos vom PC hinzufügen, ffmpeg zieht die Tonspur als MP3 heraus.
- 📋 **Warteschlange:** mehrere Links auf einmal einfügen (einer pro Zeile oder mit Leerzeichen getrennt). Doppelte werden ignoriert.
- ⏭️ **Nacheinander:** immer nur ein Download gleichzeitig, der Rest wartet brav.
- ⬇️ **Auto-Download:** jede fertige MP3 wird sofort gespeichert. Der **Download-Button** bleibt, falls du sie nochmal brauchst.
- 🏷️ **Saubere Dateinamen:** `Artist - Titel.mp3`, wenn YouTube Musik-Metadaten liefert, sonst der Videotitel.
- 🔁 **Fehler? Kein Drama:** fehlgeschlagene Links zeigen den Grund und lassen sich per Klick erneut versuchen.
- 🎧 **Beste Qualität:** yt-dlp holt die beste Audiospur, ffmpeg macht daraus eine MP3.
- 🔒 **Lokal & sicher:** die API läuft nur auf `127.0.0.1` und akzeptiert ausschließlich YouTube-Links.

## 🖱️ Ohne Programmierkenntnisse: ein Doppelklick

1. Den ganzen Ordner auf den PC kopieren (oder auf GitHub **Code → Download ZIP** und entpacken).
2. **`YouTube-MP3 starten.bat`** doppelklicken.
3. Warten, bis sich der Browser öffnet. Fertig.

Beim ersten Start installiert das Skript automatisch alles, was fehlt (Node.js, yt-dlp, ffmpeg), und hält yt-dlp danach bei jedem Start aktuell. Das schwarze Fenster offen lassen, solange die App benutzt wird. Zum Beenden einfach schließen.

> Windows fragt beim Installieren evtl. nach Erlaubnis: mit **Ja** bestätigen. Falls Windows SmartScreen warnt: **Weitere Informationen → Trotzdem ausführen**.

## 🚀 Schnellstart für Entwickler

### 1. Voraussetzungen

- [Node.js](https://nodejs.org) 20+
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) und [ffmpeg](https://ffmpeg.org) im `PATH`

Unter Windows:

```powershell
winget install yt-dlp.yt-dlp Gyan.FFmpeg.Essentials
```

macOS: `brew install yt-dlp ffmpeg`, Linux: über den Paketmanager deiner Wahl.

### 2. Installieren

```bash
git clone <repo-url>
cd YouTube-Converter
npm install
```

### 3. Starten (zwei Terminals)

```bash
npm run api     # Backend auf http://127.0.0.1:3000
```

```bash
npm start       # Frontend auf http://localhost:4200
```

Dann **http://localhost:4200** öffnen, Links einfügen, **Zur Warteschlange** klicken (oder `Strg + Enter`). Fertig.

> 💡 Beim ersten Mal fragt der Browser evtl., ob die Seite **mehrere Dateien herunterladen** darf. Einmal erlauben, dann läuft's.

## 🧠 So funktioniert's

```mermaid
flowchart LR
    A[Angular-App<br/>Warteschlange] -- "/api/download?url=…" --> B[Node-Server<br/>server/index.mjs]
    B -- spawn --> C[yt-dlp + ffmpeg]
    C -- MP3 --> B
    B -- "audio/mpeg + Dateiname" --> A
    A -- Auto-Download --> D[(Downloads-Ordner)]
```

Der Angular-Dev-Server leitet `/api` per Proxy (`proxy.conf.json`) an den Node-Server weiter. Der prüft den Link, startet yt-dlp in einem temporären Ordner, streamt die MP3 zurück und räumt danach auf.

## 📁 Projektstruktur

```
├── server/
│   ├── index.mjs              # Mini-API (node:http, keine Abhängigkeiten)
│   └── youtube-url.mjs        # Link-Prüfung (+ Test)
├── src/app/
│   ├── app.ts                 # Warteschlange & Download-Logik
│   └── app.html               # UI (Tailwind)
├── scripts/start.ps1          # Doppelklick-Start: installieren, bauen, starten, Browser öffnen
├── YouTube-MP3 starten.bat    # ruft scripts/start.ps1 auf
└── proxy.conf.json            # /api → 127.0.0.1:3000 (nur für npm start)
```

## 🧪 Tests

```bash
npm run test:api              # Link-Prüfung im Backend
npm test -- --watch=false     # Angular-Tests (u. a. Warteschlange: max. 3 gleichzeitig)
```

## 🛠️ Troubleshooting

| Problem | Lösung |
| --- | --- |
| Downloads schlagen plötzlich fehl | YouTube ändert sich oft: `yt-dlp -U` bzw. `winget upgrade yt-dlp.yt-dlp` |
| `yt-dlp konnte nicht gestartet werden` | yt-dlp ist nicht im `PATH`. Terminal nach der Installation neu öffnen |
| Nur die erste Datei wird gespeichert | Im Browser „mehrere Downloads erlauben“ bestätigen |

## ⚖️ Hinweis

Dieses Projekt ist für den privaten Gebrauch gedacht. Lade nur Inhalte herunter, an denen du die Rechte hast, und beachte die [Nutzungsbedingungen von YouTube](https://www.youtube.com/t/terms).

---

<div align="center">
Gebaut mit Angular, Tailwind und viel ❤️ für gute Musik.
</div>
