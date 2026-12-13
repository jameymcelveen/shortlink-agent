import {
  buildRequest,
  curlFor,
  groupByTag,
  OpenApiDocument,
  operationsOf,
} from './openapi';

const document: OpenApiDocument = {
  paths: {
    '/links': {
      post: {
        tags: ['Links'],
        summary: 'Create a short link',
        requestBody: {
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateLinkRequest' },
            },
          },
        },
      },
    },
    '/links/{code}/approve': {
      post: {
        tags: ['Agent'],
        summary: 'Approve a pending link',
        parameters: [
          { name: 'code', in: 'path', required: true },
          { name: 'X-Creator-Token', in: 'header' },
        ],
      },
    },
    '/links/{code}': {
      get: {
        tags: ['Links'],
        summary: 'Get a link',
        parameters: [{ name: 'code', in: 'path', required: true }],
      },
    },
  },
  components: {
    schemas: {
      CreateLinkRequest: {
        type: 'object',
        required: ['url'],
        properties: {
          url: { type: ['null', 'string'] },
          review: { type: 'boolean' },
        },
      },
    },
  },
};

describe('OpenAPI helpers', () => {
  it('turns the document into operations with body fields', () => {
    const operations = operationsOf(document);
    expect(operations.map((o) => o.id)).toEqual([
      'POST /links',
      'POST /links/{code}/approve',
      'GET /links/{code}',
    ]);
    expect(operations[0].body).toEqual([
      { name: 'url', type: 'string', required: true },
      { name: 'review', type: 'boolean', required: false },
    ]);
    expect(operations[1].body).toBeNull();
  });

  it('groups operations by tag in the order they first appear', () => {
    const groups = groupByTag(operationsOf(document));
    expect(groups.map((g) => g.tag)).toEqual(['Links', 'Agent']);
    expect(groups[0].operations).toHaveLength(2);
  });

  it('builds the request and the matching curl command', () => {
    const approve = operationsOf(document)[1];
    const request = buildRequest('https://api.test', approve, {
      parameters: { code: 'BCDFGHJ', 'X-Creator-Token': "it's-secret" },
      body: {},
    });
    expect(request.url).toBe('https://api.test/links/BCDFGHJ/approve');
    expect(request.headers).toEqual({ 'X-Creator-Token': "it's-secret" });
    expect(curlFor('POST', request)).toBe(
      "curl -i -X POST -H 'X-Creator-Token: it'\\''s-secret' 'https://api.test/links/BCDFGHJ/approve'",
    );
  });

  it('leaves empty optional body fields out', () => {
    const create = operationsOf(document)[0];
    const request = buildRequest('https://api.test', create, {
      parameters: {},
      body: { url: 'https://example.com/', review: false },
    });
    expect(request.body).toEqual({
      url: 'https://example.com/',
      review: false,
    });
    expect(curlFor('POST', request)).toContain(
      `-d '{"url":"https://example.com/","review":false}'`,
    );
  });
});
