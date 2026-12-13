/**
 * Just enough of an OpenAPI 3.1 document to list the API's operations and
 * build a form for each. The API serves the document at /openapi/v1.json.
 */
export interface OpenApiDocument {
  readonly paths: Readonly<Record<string, Readonly<Record<string, Operation>>>>;
  readonly components?: {
    readonly schemas?: Readonly<Record<string, Schema>>;
  };
}

interface Operation {
  readonly tags?: readonly string[];
  readonly summary?: string;
  readonly parameters?: readonly {
    readonly name: string;
    readonly in: string;
    readonly required?: boolean;
  }[];
  readonly requestBody?: {
    readonly content?: Readonly<Record<string, { readonly schema?: Schema }>>;
  };
}

interface Schema {
  readonly $ref?: string;
  readonly type?: string | readonly string[];
  readonly required?: readonly string[];
  readonly properties?: Readonly<Record<string, Schema>>;
}

/** Where a parameter goes in the request. */
export type ParameterPlace = 'path' | 'query' | 'header';

export interface ApiParameter {
  readonly name: string;
  readonly in: ParameterPlace;
}

/** One field of a JSON body. Only strings and booleans are needed today. */
export interface BodyField {
  readonly name: string;
  readonly type: 'string' | 'boolean';
  readonly required: boolean;
}

/** One method on one path, ready to become a form. */
export interface ApiOperation {
  readonly id: string;
  readonly method: string;
  readonly path: string;
  readonly tag: string;
  readonly summary: string;
  readonly parameters: readonly ApiParameter[];
  /** Null when the operation takes no JSON body. */
  readonly body: readonly BodyField[] | null;
}

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

function resolve(document: OpenApiDocument, schema: Schema): Schema {
  const name = schema.$ref?.split('/').pop();
  return (name && document.components?.schemas?.[name]) || schema;
}

function fieldType(schema: Schema): BodyField['type'] {
  const types = Array.isArray(schema.type) ? schema.type : [schema.type];
  return types.includes('boolean') ? 'boolean' : 'string';
}

function bodyFields(
  document: OpenApiDocument,
  operation: Operation,
): readonly BodyField[] | null {
  const schema = operation.requestBody?.content?.['application/json']?.schema;
  if (!schema) {
    return null;
  }
  const resolved = resolve(document, schema);
  const required = resolved.required ?? [];
  return Object.entries(resolved.properties ?? {}).map(([name, field]) => ({
    name,
    type: fieldType(resolve(document, field)),
    required: required.includes(name),
  }));
}

/** Every operation in the document, in document order. */
export function operationsOf(
  document: OpenApiDocument,
): readonly ApiOperation[] {
  return Object.entries(document.paths).flatMap(([path, methods]) =>
    Object.entries(methods)
      .filter(([method]) => METHODS.includes(method))
      .map(
        ([method, operation]): ApiOperation => ({
          id: `${method.toUpperCase()} ${path}`,
          method: method.toUpperCase(),
          path,
          tag: operation.tags?.[0] ?? 'Other',
          summary: operation.summary ?? '',
          parameters: (operation.parameters ?? [])
            .filter((p): p is ApiParameter =>
              ['path', 'query', 'header'].includes(p.in),
            )
            .map((p) => ({ name: p.name, in: p.in })),
          body: bodyFields(document, operation),
        }),
      ),
  );
}

/** Operations grouped by their first tag, groups in first-seen order. */
export function groupByTag(
  operations: readonly ApiOperation[],
): readonly {
  readonly tag: string;
  readonly operations: readonly ApiOperation[];
}[] {
  const groups = new Map<string, ApiOperation[]>();
  for (const operation of operations) {
    const group = groups.get(operation.tag) ?? [];
    group.push(operation);
    groups.set(operation.tag, group);
  }
  return Array.from(groups, ([tag, list]) => ({ tag, operations: list }));
}

/** What a visitor filled in for one operation. */
export interface RequestValues {
  readonly parameters: Readonly<Record<string, string>>;
  readonly body: Readonly<Record<string, string | boolean>>;
}

/** The request to send: URL, headers and JSON body. */
export interface BuiltRequest {
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: Readonly<Record<string, string | boolean>> | null;
}

export function buildRequest(
  baseUrl: string,
  operation: ApiOperation,
  values: RequestValues,
): BuiltRequest {
  let path = operation.path;
  const query: string[] = [];
  const headers: Record<string, string> = {};
  for (const parameter of operation.parameters) {
    const value = values.parameters[parameter.name] ?? '';
    if (parameter.in === 'path') {
      path = path.replace(`{${parameter.name}}`, encodeURIComponent(value));
    } else if (value !== '' && parameter.in === 'query') {
      query.push(
        `${encodeURIComponent(parameter.name)}=${encodeURIComponent(value)}`,
      );
    } else if (value !== '') {
      headers[parameter.name] = value;
    }
  }
  let body: Record<string, string | boolean> | null = null;
  if (operation.body) {
    body = {};
    headers['Content-Type'] = 'application/json';
    for (const field of operation.body) {
      const value = values.body[field.name];
      if (value !== undefined && value !== '') {
        body[field.name] = value;
      }
    }
  }
  const search = query.length > 0 ? `?${query.join('&')}` : '';
  return { url: `${baseUrl}${path}${search}`, headers, body };
}

/** Quotes a value for a POSIX shell. */
function shellQuote(value: string): string {
  return `'${value.split("'").join("'\\''")}'`;
}

/** The same request as a curl command a visitor can paste into a terminal. */
export function curlFor(method: string, request: BuiltRequest): string {
  const parts = ['curl', '-i'];
  if (method !== 'GET') {
    parts.push('-X', method);
  }
  for (const [name, value] of Object.entries(request.headers)) {
    parts.push('-H', shellQuote(`${name}: ${value}`));
  }
  if (request.body) {
    parts.push('-d', shellQuote(JSON.stringify(request.body)));
  }
  parts.push(shellQuote(request.url));
  return parts.join(' ');
}
