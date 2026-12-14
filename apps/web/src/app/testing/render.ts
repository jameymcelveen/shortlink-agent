import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, Provider } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  provideRouter,
  Router,
  RouterOutlet,
  withComponentInputBinding,
} from '@angular/router';
import { provideNoopSkyAnimations } from '@skyux/core';
import { provideInitialTheme } from '@skyux/theme';
import { API_BASE_URL } from '../api/api-base-url';
import { appRoutes } from '../app.routes';
import { provideGuidedTour } from '../tour/tour';

/** The API address the tests expect calls to go to. */
export const TEST_API = 'https://api.test';

@Component({
  selector: 'sla-test-host',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
class TestHost {}

/** SKY UX tabs finish some updates in a timer, so let those run too. */
export async function settle(
  fixture: ComponentFixture<unknown>,
): Promise<void> {
  await fixture.whenStable();
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
}

/**
 * Renders the real app routes at a URL, with HTTP faked. Every test goes
 * through the router, the same way a visitor does.
 */
export async function renderApp(url: string, providers: Provider[] = []) {
  await TestBed.configureTestingModule({
    imports: [TestHost],
    providers: [
      provideRouter(appRoutes, withComponentInputBinding()),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideNoopSkyAnimations(),
      provideInitialTheme('modern'),
      provideGuidedTour(),
      { provide: API_BASE_URL, useValue: TEST_API },
      ...providers,
    ],
  }).compileComponents();

  const fixture = TestBed.createComponent(TestHost);
  const router = TestBed.inject(Router);
  const http = TestBed.inject(HttpTestingController);
  await router.navigateByUrl(url);
  await settle(fixture);

  const element = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    router,
    http,
    element,
    loader: TestbedHarnessEnvironment.loader(fixture),
    text: () => element.textContent ?? '',
  };
}
