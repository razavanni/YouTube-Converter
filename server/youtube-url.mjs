const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be']);

// Trust boundary: only YouTube links reach yt-dlp.
export function isYoutubeUrl(value) {
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}
