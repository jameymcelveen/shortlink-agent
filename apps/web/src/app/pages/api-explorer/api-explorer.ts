import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
  HttpResponse,
} from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { SkyCheckboxModule, SkyInputBoxModule } from '@skyux/forms';
import {
  SkyLabelModule,
  SkyStatusIndicatorModule,
  SkyWaitModule,
} from '@skyux/indicators';
import { SkyBoxModule } from '@skyux/layout';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../api/api-base-url';
import { CreatedLinks } from '../../api/created-links';
import { CREATOR_TOKEN_HEADER, CreatedLink } from '../../api/link-api';
import {
  ApiOperation,
  buildRequest,
  BuiltRequest,
  curlFor,
  groupByTag,
  OpenApiDocument,
  operationsOf,
} from '../../api/openapi';
import { problemMessage } from '../../api/problem-message';
import { IsoArt } from '../iso-art/iso-art';

/** The example the empty state and a fresh POST /links start with. */
export const EXAMPLE_URL = 'https://example.com/docs/getting-started';

/** The operation the empty state points to. */
export const FIRST_OPERATION = 'POST /links';

/** The redirect cannot be read by a page on another origin, so it opens in a tab. */
const REDIRECT_PATH = '/{code}';

/** What came back from one call. */
interface ExplorerResponse {
  readonly status: number;
  readonly statusText: string;
  readonly elapsedMs: number;
  readonly headers: readonly (readonly [string, string])[];
  readonly body: string;
}

/** Pretty-prints JSON and leaves anything else as it is. */
function formatBody(text: string | null): string {
  if (!text) {
    return '';
  }
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

function headerList(
  headers: HttpHeaders,
): readonly (readonly [string, string])[] {
  return headers
    .keys()
    .map((name): readonly [string, string] => [name, headers.get(name) ?? '']);
}

/**
 * API explorer: reads the live OpenAPI document, lists every operation by
 * tag, and builds a small form for the one picked. Send calls the real API
 * and shows the status, the headers the browser may read, the body and the
 * time taken, with the matching curl command beside it.
 */
@Component({
  selector: 'sla-api-explorer',
  imports: [
    IsoArt,
    SkyBoxModule,
    SkyCheckboxModule,
    SkyInputBoxModule,
    SkyLabelModule,
    SkyStatusIndicatorModule,
    SkyWaitModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './api-explorer.html',
  styleUrl: './api-explorer.scss',
})
export class ApiExplorer implements OnInit {
  readonly #http = inject(HttpClient);
  readonly #baseUrl = inject(API_BASE_URL);
  readonly #created = inject(CreatedLinks);

  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly operations = signal<readonly ApiOperation[]>([]);
  protected readonly groups = computed(() => groupByTag(this.operations()));
  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(
    () => this.operations().find((o) => o.id === this.selectedId()) ?? null,
  );

  protected readonly parameters = signal<Readonly<Record<string, string>>>({});
  protected readonly body = signal<Readonly<Record<string, string | boolean>>>(
    {},
  );

  protected readonly sending = signal(false);
  protected readonly response = signal<ExplorerResponse | null>(null);
  protected readonly sendError = signal<string | null>(null);
  protected readonly copied = signal(false);

  protected readonly request = computed((): BuiltRequest | null => {
    const operation = this.selected();
    return operation
      ? buildRequest(this.#baseUrl, operation, {
          parameters: this.parameters(),
          body: this.body(),
        })
      : null;
  });

  protected readonly curl = computed(() => {
    const operation = this.selected();
    const request = this.request();
    return operation && request ? curlFor(operation.method, request) : '';
  });

  public async ngOnInit(): Promise<void> {
    try {
      const document = await firstValueFrom(
        this.#http.get<OpenApiDocument>(`${this.#baseUrl}/openapi/v1.json`),
      );
      this.operations.set(operationsOf(document));
    } catch (error: unknown) {
      this.loadError.set(problemMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected isRedirect(operation: ApiOperation): boolean {
    return operation.method === 'GET' && operation.path === REDIRECT_PATH;
  }

  protected methodTone(method: string): 'info' | 'success' {
    return method === 'GET' ? 'info' : 'success';
  }

  protected startHere(): void {
    this.select(FIRST_OPERATION);
  }

  /** Picks an operation and fills its form from the newest link, if any. */
  protected select(id: string): void {
    const operation = this.operations().find((o) => o.id === id);
    if (!operation) {
      return;
    }
    const newest: CreatedLink | undefined = this.#created.links()[0];
    const parameters: Record<string, string> = {};
    for (const parameter of operation.parameters) {
      parameters[parameter.name] =
        parameter.name === 'code'
          ? (newest?.code ?? '')
          : parameter.name === CREATOR_TOKEN_HEADER
            ? (newest?.creatorToken ?? '')
            : '';
    }
    const body: Record<string, string | boolean> = {};
    for (const field of operation.body ?? []) {
      body[field.name] =
        field.type === 'boolean'
          ? false
          : field.name === 'url'
            ? EXAMPLE_URL
            : '';
    }
    this.selectedId.set(id);
    this.parameters.set(parameters);
    this.body.set(body);
    this.response.set(null);
    this.sendError.set(null);
    this.copied.set(false);
  }

  protected setParameter(name: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.parameters.update((values) => ({ ...values, [name]: value }));
  }

  protected setText(name: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.body.update((values) => ({ ...values, [name]: value }));
  }

  protected setFlag(name: string, checked: boolean): void {
    this.body.update((values) => ({ ...values, [name]: checked }));
  }

  protected isChecked(name: string): boolean {
    return this.body()[name] === true;
  }

  protected textValue(name: string): string {
    const value = this.body()[name];
    return typeof value === 'string' ? value : '';
  }

  protected async send(): Promise<void> {
    const operation = this.selected();
    const request = this.request();
    if (!operation || !request || this.sending()) {
      return;
    }
    this.sending.set(true);
    this.response.set(null);
    this.sendError.set(null);
    const started = performance.now();
    try {
      const reply: HttpResponse<string> = await firstValueFrom(
        this.#http.request(operation.method, request.url, {
          body: request.body,
          headers: request.headers,
          observe: 'response',
          responseType: 'text',
        }),
      );
      this.#show(reply, started);
      this.#remember(operation, reply.body);
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status !== 0) {
        this.response.set({
          status: error.status,
          statusText: error.statusText,
          elapsedMs: Math.round(performance.now() - started),
          headers: headerList(error.headers),
          body: formatBody(
            typeof error.error === 'string' ? error.error : null,
          ),
        });
      } else {
        this.sendError.set(problemMessage(error));
      }
    } finally {
      this.sending.set(false);
    }
  }

  protected async copyCurl(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.curl());
      this.copied.set(true);
    } catch {
      this.copied.set(false);
    }
  }

  #show(reply: HttpResponse<string>, started: number): void {
    this.response.set({
      status: reply.status,
      statusText: reply.statusText,
      elapsedMs: Math.round(performance.now() - started),
      headers: headerList(reply.headers),
      body: formatBody(reply.body),
    });
  }

  /** A link made here joins this browser's links, so other tabs can use it. */
  #remember(operation: ApiOperation, body: string | null): void {
    if (operation.id !== FIRST_OPERATION || !body) {
      return;
    }
    try {
      this.#created.add(JSON.parse(body) as CreatedLink);
    } catch {
      // Not JSON, so nothing to remember.
    }
  }
}
