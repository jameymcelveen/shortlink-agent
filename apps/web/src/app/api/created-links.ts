import { Injectable, signal } from '@angular/core';
import { CreatedLink, LinkStatus } from './link-api';

/**
 * The links this visitor made in this browser session, newest first.
 * Home and Agent trace add to it, and Overview shows it, so a page can hand
 * off to another without putting the link in the URL. Creator tokens stay in
 * memory only: closing the tab forgets them.
 */
@Injectable({ providedIn: 'root' })
export class CreatedLinks {
  readonly #links = signal<readonly CreatedLink[]>([]);

  public readonly links = this.#links.asReadonly();

  public add(link: CreatedLink): void {
    this.#links.update((links) => [link, ...links]);
  }

  /** Records a new status after the creator approves or rejects a link. */
  public setStatus(code: string, status: LinkStatus): void {
    this.#links.update((links) =>
      links.map((link) => (link.code === code ? { ...link, status } : link)),
    );
  }
}
