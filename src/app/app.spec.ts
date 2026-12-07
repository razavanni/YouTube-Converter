import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('YouTube → MP3');
  });

  it('downloads up to 3 links at once and saves each', async () => {
    let active = 0;
    let maxActive = 0;
    vi.stubGlobal('fetch', async (url: string) => {
      maxActive = Math.max(maxActive, ++active);
      await new Promise((r) => setTimeout(r, 5));
      active--;
      const id = new URL(url, 'http://x').searchParams.get('url')!.slice(-1);
      return new Response('mp3', {
        headers: { 'Content-Disposition': `attachment; filename*=UTF-8''Song%20${id}.mp3` },
      });
    });
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => {};
    const saved: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved.push(this.download);
    });

    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('textarea')!;
    input.value =
      'https://youtu.be/1\nhttps://youtu.be/2  https://youtu.be/1 https://youtu.be/3 https://youtu.be/4 https://youtu.be/5';
    el.querySelector('form')!.dispatchEvent(new Event('submit'));

    await vi.waitFor(() => expect(saved).toHaveLength(5));
    expect([...saved].sort()).toEqual([1, 2, 3, 4, 5].map((n) => `Song ${n}.mp3`));
    expect(maxActive).toBe(3); // parallel, but capped
    vi.unstubAllGlobals();
  });
});
