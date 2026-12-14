import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopSkyAnimations } from '@skyux/core';
import { provideInitialTheme } from '@skyux/theme';
import { LIVE_LOG_LINK } from './live-log-link';
import { LiveLogPanel, QIKLOG_EMBED_SCRIPT } from './live-log-panel';

@Component({
  selector: 'sla-host',
  imports: [LiveLogPanel],
  template: '<sla-live-log-panel />',
})
class Host {}

const LINK = 'https://qiklog.com/l/examplelink';

function embedScripts(): HTMLScriptElement[] {
  return Array.from(
    document.head.querySelectorAll<HTMLScriptElement>(
      `script[src="${QIKLOG_EMBED_SCRIPT}"]`,
    ),
  );
}

async function render(link: string | undefined) {
  await TestBed.configureTestingModule({
    imports: [Host],
    providers: [
      provideInitialTheme('modern'),
      provideNoopSkyAnimations(),
      { provide: LIVE_LOG_LINK, useValue: link },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('LiveLogPanel', () => {
  afterEach(() => embedScripts().forEach((script) => script.remove()));

  it('streams the link with QikLog embed while live logs are on', async () => {
    const page = await render(LINK);

    const tail = page.querySelector('qiklog-tail');
    expect(tail?.getAttribute('link')).toBe(LINK);
    expect(['light', 'dark']).toContain(tail?.getAttribute('theme'));
    expect(page.textContent).toContain('streamed from QikLog');
    expect(embedScripts()).toHaveLength(1);
    expect(embedScripts()[0].type).toBe('module');
  });

  it('shows nothing and loads nothing while live logs are off', async () => {
    const page = await render(undefined);

    expect(page.querySelector('qiklog-tail')).toBeNull();
    expect(page.textContent).not.toContain('streamed from QikLog');
    expect(embedScripts()).toHaveLength(0);
  });
});
