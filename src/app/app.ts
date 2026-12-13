import { Component, computed, signal } from '@angular/core';

const PARALLEL = 3; // more makes YouTube throttle and keeps the PC busy with ffmpeg

type Job = {
  id: number;
  url: string; // YouTube link, or for a local video a key that spots duplicates
  upload?: File; // local video whose sound is extracted on the server
  status: 'waiting' | 'loading' | 'done' | 'error';
  name?: string;
  file?: string; // blob URL, kept so the download button works later
  error?: string;
};

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  protected readonly jobs = signal<Job[]>([]);
  protected readonly dragging = signal(false);
  protected readonly doneCount = computed(
    () => this.jobs().filter((j) => j.status === 'done').length,
  );
  private nextId = 0;
  private active = 0;

  protected add(input: HTMLTextAreaElement) {
    const queued = new Set(this.jobs().map((j) => j.url));
    const urls = [...new Set(input.value.split(/\s+/).filter((u) => u && !queued.has(u)))];
    this.jobs.update((jobs) => [
      ...jobs,
      ...urls.map((url) => ({ id: this.nextId++, url, status: 'waiting' as const })),
    ]);
    input.value = '';
    this.run();
  }

  protected addFiles(files: FileList | null | undefined) {
    const queued = new Set(this.jobs().map((j) => j.url));
    const fresh = [...(files ?? [])].filter(
      (f) =>
        /^(video|audio)\//.test(f.type) || /\.(mp4|mov|m4v|mkv|webm|avi|3gp|wmv)$/i.test(f.name),
    );
    const jobs = fresh
      .map((f) => ({ f, key: `file:${f.name}:${f.size}:${f.lastModified}` }))
      .filter(({ key }) => !queued.has(key) && queued.add(key))
      .map(({ f, key }) => ({
        id: this.nextId++,
        url: key,
        upload: f,
        name: f.name,
        status: 'waiting' as const,
      }));
    this.jobs.update((all) => [...all, ...jobs]);
    this.run();
  }

  protected save(job: Job) {
    const link = document.createElement('a');
    link.href = job.file!;
    link.download = job.name!;
    link.click();
  }

  protected retry(job: Job) {
    this.patch(job.id, { status: 'waiting', error: undefined });
    this.run();
  }

  protected remove(job: Job) {
    if (job.file) URL.revokeObjectURL(job.file);
    this.jobs.update((jobs) => jobs.filter((j) => j.id !== job.id));
  }

  protected clearDone() {
    this.jobs()
      .filter((j) => j.status === 'done')
      .forEach((j) => this.remove(j));
  }

  // Up to PARALLEL jobs at once; each finished job pulls the next waiting one.
  private run() {
    let job: Job | undefined;
    while (this.active < PARALLEL && (job = this.jobs().find((j) => j.status === 'waiting'))) {
      this.active++;
      // process() marks the job 'loading' synchronously, so find() won't pick it twice
      this.process(job).finally(() => {
        this.active--;
        this.run();
      });
    }
  }

  private async process(job: Job) {
    this.patch(job.id, { status: 'loading' });
    try {
      const res = job.upload
        ? await fetch('/api/convert', {
            method: 'POST',
            body: job.upload,
            headers: { 'X-Filename': encodeURIComponent(job.upload.name) },
          })
        : await fetch(`/api/download?url=${encodeURIComponent(job.url)}`);
      if (!res.ok) throw new Error(await res.text());

      const encoded = res.headers
        .get('Content-Disposition')
        ?.match(/filename\*=UTF-8''([^;]+)/)?.[1];
      const done = {
        status: 'done' as const,
        name: encoded ? decodeURIComponent(encoded) : 'download.mp3',
        file: URL.createObjectURL(await res.blob()),
      };
      if (!this.jobs().some((j) => j.id === job.id)) return URL.revokeObjectURL(done.file); // removed meanwhile
      this.patch(job.id, done);
      this.save({ ...job, ...done });
    } catch (e) {
      this.patch(job.id, { status: 'error', error: e instanceof Error ? e.message : String(e) });
    }
  }

  private patch(id: number, changes: Partial<Job>) {
    this.jobs.update((jobs) => jobs.map((j) => (j.id === id ? { ...j, ...changes } : j)));
  }
}
