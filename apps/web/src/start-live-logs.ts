import { environment } from './environments/environment';
import { loadLiveLogsFromApi } from './live-logs';

/**
 * Production: asks the API for its QikLog link, so swapping links never needs
 * a new web build. The API answers 404 while live logs are off, and then the
 * site starts as usual. The development build swaps this file for
 * start-live-logs.development.ts (see fileReplacements in project.json).
 */
export function startLiveLogs(): Promise<boolean> {
  return loadLiveLogsFromApi(environment.apiBaseUrl);
}
