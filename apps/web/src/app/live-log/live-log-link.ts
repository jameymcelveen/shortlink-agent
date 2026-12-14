import { InjectionToken } from '@angular/core';
import { liveLogLink } from '../../live-logs';

/**
 * The QikLog link the site found at startup, or undefined while live logs
 * are off. The live log panel shows only when it is set.
 */
export const LIVE_LOG_LINK = new InjectionToken<string | undefined>(
  'LIVE_LOG_LINK',
  { providedIn: 'root', factory: liveLogLink },
);
