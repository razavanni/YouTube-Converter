# YouTube → MP3

Angular-App: YouTube-Link einfügen, MP3 herunterladen. Ein kleiner Node-Server (`server/`) ruft dafür `yt-dlp` + `ffmpeg` auf.

## Voraussetzungen

```powershell
winget install yt-dlp.yt-dlp Gyan.FFmpeg.Essentials
```

YouTube ändert sich oft. Wenn Downloads fehlschlagen, zuerst `yt-dlp -U` bzw. `winget upgrade yt-dlp.yt-dlp`.

## Starten (zwei Terminals)

```powershell
npm run api
```

```powershell
npm start
```

Dann http://localhost:4200 öffnen.

## Tests

```powershell
npm run test:api
```

```powershell
npm test -- --watch=false
```

Nur für Inhalte nutzen, an denen du die Rechte hast (YouTube-ToS).
