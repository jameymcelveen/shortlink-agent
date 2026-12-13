import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of } from 'rxjs';
import { API_BASE_URL } from './api-base-url';

/** What POST /links returns. Mirrors CreateLinkResult in the .NET API. */
export interface CreatedLink {
  readonly code: string;
  readonly shortUrl: string;
}

/** The API's answer to GET /health, reduced to what the page shows. */
export type ApiHealth = 'up' | 'down';

/** A thin, typed client for the ShortLink API. */
@Injectable({ providedIn: 'root' })
export class LinkApi {
  readonly #http = inject(HttpClient);
  readonly #baseUrl = inject(API_BASE_URL);

  /** Creates a short link. The API refuses unsafe or private addresses. */
  public create(url: string): Observable<CreatedLink> {
    return this.#http.post<CreatedLink>(`${this.#baseUrl}/links`, { url });
  }

  /** Never errors: any failure to reach the API counts as down. */
  public health(): Observable<ApiHealth> {
    return this.#http
      .get(`${this.#baseUrl}/health`, { responseType: 'text' })
      .pipe(
        map((): ApiHealth => 'up'),
        catchError(() => of<ApiHealth>('down')),
      );
  }
}
