import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isYoutubeUrl } from './youtube-url.mjs';

test('accepts YouTube links', () => {
  assert.ok(isYoutubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'));
  assert.ok(isYoutubeUrl('https://youtu.be/dQw4w9WgXcQ'));
  assert.ok(isYoutubeUrl('https://music.youtube.com/watch?v=abc'));
});

test('rejects everything else', () => {
  assert.ok(!isYoutubeUrl('https://evil.com/watch?v=abc'));
  assert.ok(!isYoutubeUrl('https://youtube.com.evil.com/'));
  assert.ok(!isYoutubeUrl('javascript:alert(1)'));
  assert.ok(!isYoutubeUrl('--exec=calc'));
  assert.ok(!isYoutubeUrl(''));
});
