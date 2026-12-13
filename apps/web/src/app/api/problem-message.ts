import { HttpErrorResponse } from '@angular/common/http';

/**
 * Turns an API error into one plain sentence for the page. The API answers
 * with RFC 9457 problem details, so the detail field is shown when it is there.
 */
export function problemMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'The API could not be reached. Try again in a moment.';
    }
    if (error.status === 429) {
      return 'Too many requests from your address. Wait a minute and try again.';
    }
    const body: unknown = error.error;
    if (
      typeof body === 'object' &&
      body !== null &&
      'detail' in body &&
      typeof body.detail === 'string'
    ) {
      return body.detail;
    }
  }
  return 'Something went wrong. Try again in a moment.';
}
