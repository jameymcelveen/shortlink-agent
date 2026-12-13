import { InjectionToken } from '@angular/core';

/** Where the ShortLink API lives, with no trailing slash. */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');
