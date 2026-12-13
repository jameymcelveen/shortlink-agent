import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  effect,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { SkyAlertModule } from '@skyux/indicators';
import {
  type SkyProgressIndicatorMessage,
  SkyProgressIndicatorMessageType,
  SkyProgressIndicatorModule,
} from '@skyux/progress-indicator';
import { Subject } from 'rxjs';
import { SOURCE_URL } from '../pages/showcase-pages';
import { TourService } from './tour';
import { TourStop } from './tour-stops';

/**
 * The guided tour: Jamey's sightseeing checklist, drawn with the SKY UX
 * waterfall progress indicator. SKY UX meant the waterfall for a task a
 * person finishes over more than one sitting, which is what this is.
 *
 * The waterfall only knows one active step, with every step before it done.
 * So the active step is the first stop not seen yet, and the visitor's seen
 * stops come from TourService, not from the indicator. A stop seen out of
 * order is marked "(seen)" in its label and skipped once the visitor gets
 * there.
 */
@Component({
  selector: 'sla-guided-tour',
  imports: [RouterLink, SkyAlertModule, SkyProgressIndicatorModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './guided-tour.html',
  styleUrl: './guided-tour.scss',
})
export class GuidedTour {
  readonly #window = inject(DOCUMENT).defaultView;
  protected readonly tour = inject(TourService);
  protected readonly sourceUrl = SOURCE_URL;
  protected readonly messages = new Subject<
    SkyProgressIndicatorMessage | SkyProgressIndicatorMessageType
  >();
  /** Read once: the indicator takes its starting step when it is created. */
  protected readonly startingIndex = this.tour.nextIndex();

  readonly #ready = signal(false);

  constructor() {
    // The indicator sets its first step after its content is ready, so
    // later moves wait a tick for that.
    this.#window?.setTimeout(() => this.#ready.set(true));
    effect(() => {
      const next = this.tour.nextIndex();
      if (!this.#ready()) {
        return;
      }
      this.messages.next(
        next >= this.tour.stops.length
          ? { type: SkyProgressIndicatorMessageType.Finish }
          : {
              type: SkyProgressIndicatorMessageType.GoTo,
              data: { activeIndex: next },
            },
      );
    });
  }

  protected label(stop: TourStop, index: number): string {
    const seenAhead =
      index > this.tour.nextIndex() && this.tour.seen().has(stop.id);
    return seenAhead ? `${stop.title} (seen)` : stop.title;
  }

  /** On a phone the panel covers the page, so get it out of the way. */
  protected went(): void {
    if (this.#window?.matchMedia?.('(width <= 600px)').matches) {
      this.tour.close();
    }
  }
}
