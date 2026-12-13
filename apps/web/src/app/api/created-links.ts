import { Injectable, signal } from '@angular/core';
import { CreatedLink } from './link-api';

/**
 * The links this visitor made in this browser session, newest first.
 * Home adds to it and Overview shows it, so the hero card can hand off to
 * Overview without putting the link in the URL.
 */
@Injectable({ providedIn: 'root' })
export class CreatedLinks {
  readonly #links = signal<readonly CreatedLink[]>([]);

  public readonly links = this.#links.asReadonly();

  public add(link: CreatedLink): void {
    this.#links.update((links) => [link, ...links]);
  }
}
