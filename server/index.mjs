import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isYoutubeUrl } from './youtube-url.mjs';

const PORT = 3000;
const WEB = fileURLToPath(new URL('../dist/youtube-converter/browser/', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  if (pathname !== '/api/download') return serveApp(res, pathname);

  const link = searchParams.get('url') ?? '';
  if (!isYoutubeUrl(link)) return send(res, 400, 'Bitte einen gültigen YouTube-Link angeben.');

  const dir = await mkdtemp(join(tmpdir(), 'yt-mp3-'));
  const ytdlp = spawn('yt-dlp', [
    '--js-runtimes', 'node', // YouTube needs a JS runtime; Node is already here
    '--no-playlist', '-x', '--audio-format', 'mp3', '--audio-quality', '0',
    // "Artist - Track" when YouTube has music metadata, otherwise the video title
    '-o', join(dir, '%(artist&{} - |)s%(track,title)s.%(ext)s'),
    '--', link, // "--" so a crafted link can never be read as an option
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  // One cleanup point for every path: done, error or client gone.
  res.on('close', () => {
    ytdlp.kill();
    rm(dir, { recursive: true, force: true });
  });

  let err = '';
  ytdlp.stderr.on('data', (d) => (err += d));
  ytdlp.on('error', (e) => send(res, 500, `yt-dlp konnte nicht gestartet werden: ${e.message}`));
  ytdlp.on('close', async (code) => {
    if (res.headersSent || res.destroyed) return;
    try {
      // Read the name from disk: yt-dlp's stdout uses the console codepage on Windows and mangles ’, ä, …
      const name = (await readdir(dir)).find((f) => f.endsWith('.mp3'));
      if (code !== 0 || !name) return send(res, 500, err.trim().split(/\r?\n/).pop() || 'Download fehlgeschlagen.');

      const file = join(dir, name);
      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Content-Length': (await stat(file)).size,
        'Content-Disposition': `attachment; filename="download.mp3"; filename*=UTF-8''${encodeURIComponent(name).replaceAll("'", '%27')}`,
      });
      createReadStream(file).pipe(res);
    } catch (e) {
      send(res, 500, `Datei konnte nicht gelesen werden: ${e.message}`);
    }
  });
}).listen(PORT, '127.0.0.1', () => console.log(`App läuft auf http://127.0.0.1:${PORT}`));

// Serves the built Angular app (npm run build), so one process is enough.
async function serveApp(res, pathname) {
  try {
    const file = resolve(WEB, '.' + decodeURIComponent(pathname));
    if (file !== resolve(WEB) && !file.startsWith(resolve(WEB) + sep)) return send(res, 403, 'Forbidden'); // no ../ out of the app folder
    const target = (await stat(file).catch(() => null))?.isFile() ? file : join(WEB, 'index.html');
    const { size } = await stat(target);
    res.writeHead(200, { 'Content-Type': TYPES[extname(target)] ?? 'application/octet-stream', 'Content-Length': size });
    createReadStream(target).pipe(res);
  } catch {
    send(res, 404, 'App nicht gefunden. Zuerst "npm run build" ausführen.');
  }
}

function send(res, status, text) {
  if (res.headersSent) return;
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' }).end(text);
}
