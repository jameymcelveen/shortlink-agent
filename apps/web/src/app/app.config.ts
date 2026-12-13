import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideInitialTheme } from '@skyux/theme';
import { environment } from '../environments/environment';
import { API_BASE_URL } from './api/api-base-url';
import { appRoutes } from './app.routes';
import { ColorModeService } from './shell/color-mode';
import { provideGuidedTour } from './tour/tour';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(appRoutes, withComponentInputBinding()),
    provideHttpClient(withFetch()),
    provideInitialTheme('modern'),
    // After the theme starts, apply the saved or system color mode.
    provideAppInitializer(() => {
      inject(ColorModeService);
    }),
    provideGuidedTour(),
    { provide: API_BASE_URL, useValue: environment.apiBaseUrl },
  ],
};
