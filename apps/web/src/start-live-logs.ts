/**
 * Production: QikLog live logs are for local debugging only, so the public
 * site never loads them. The development build swaps this file for
 * start-live-logs.development.ts (see fileReplacements in project.json).
 */
export function startLiveLogs(): Promise<boolean> {
  return Promise.resolve(false);
}
