import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { startLiveLogs } from './start-live-logs';

// Live logs load first, when they are on, so they see the app's first API calls.
startLiveLogs()
  .then(() => bootstrapApplication(App, appConfig))
  .catch((err) => console.error(err));
