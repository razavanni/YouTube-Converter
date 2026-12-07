import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected async download(url: string) {
    this.loading.set(true);
    this.error.set('');
    try {
      const res = await fetch(`/api/download?url=${encodeURIComponent(url.trim())}`);
      if (!res.ok) throw new Error(await res.text());

      const header = res.headers.get('Content-Disposition') ?? '';
      const name = header.match(/filename\*=UTF-8''([^;]+)/)?.[1];
      const link = document.createElement('a');
      link.href = URL.createObjectURL(await res.blob());
      link.download = name ? decodeURIComponent(name) : 'download.mp3';
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.loading.set(false);
    }
  }
}
