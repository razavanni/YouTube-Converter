import { Component, computed, signal } from '@angular/core';

type Job = {
  id: number;
  url: string;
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
  protected readonly doneCount = computed(
    () => this.jobs().filter((j) => j.status === 'done').length,
  );
  private nextId = 0;
  private running = false;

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

  // One job at a time, until nothing is waiting.
  private async run() {
    if (this.running) return;
    this.running = true;
    let job: Job | undefined;
    while ((job = this.jobs().find((j) => j.status === 'waiting'))) await this.process(job);
    this.running = false;
  }

  private async process(job: Job) {
    this.patch(job.id, { status: 'loading' });
    try {
      const res = await fetch(`/api/download?url=${encodeURIComponent(job.url)}`);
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
