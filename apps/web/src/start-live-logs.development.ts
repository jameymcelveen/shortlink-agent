import { environment } from './environments/environment';
import { loadLiveLogs } from './live-logs';

/** Development: load QikLog live logs when apps/web/qiklog.local.json holds a link. */
export function startLiveLogs(): Promise<boolean> {
  return loadLiveLogs(environment.apiBaseUrl, '/qiklog.local.json');
}
