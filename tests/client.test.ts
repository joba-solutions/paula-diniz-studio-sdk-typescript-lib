import { afterEach, describe, expect, it, vi } from 'vitest';
import { ZodError } from 'zod';
import {
  ApiError,
  createClient,
  resolveStudioHome,
  studioHome,
  type ClientOptions,
} from '../src/index.js';
import { artworkSchema, testimonialSchema } from '../src/models.js';
import artworkDocument from './fixtures/artwork.json' with { type: 'json' };
import artworksDocument from './fixtures/artworks.json' with { type: 'json' };
import categoriesDocument from './fixtures/categories.json' with { type: 'json' };
import mediaDocument from './fixtures/media.json' with { type: 'json' };
import studioHomeDocument from './fixtures/home.json' with { type: 'json' };
import testimonialDocument from './fixtures/testimonial.json' with { type: 'json' };
import testimonialsDocument from './fixtures/testimonials.json' with { type: 'json' };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function client(overrides: Partial<ClientOptions> = {}) {
  return createClient({
    base: 'https://api.studio.example.com',
    getToken: async () => 'access-token',
    ...overrides,
  });
}

describe('follow', () => {
  it('sets the bearer header, expands the placeholders and appends the query', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ subject: 'user_1' }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await client().follow(
      { href: '/artworks/{id}', rel: 'artwork', httpMethod: 'GET', templated: true },
      { params: { id: '01H' }, query: { view: 'full' } },
    );

    expect(result).toEqual({ subject: 'user_1' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.studio.example.com/artworks/01H?view=full');
    expect((init.headers as Headers).get('Authorization')).toBe('Bearer access-token');
  });

  it('parses the home, me and categories documents through their links', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(studioHomeDocument))
      .mockResolvedValueOnce(
        jsonResponse({
          subject: 'user_1',
          kind: 'artist',
          links: { self: { href: '/me', rel: 'self', httpMethod: 'GET' } },
        }),
      )
      .mockResolvedValueOnce(jsonResponse(categoriesDocument));
    vi.stubGlobal('fetch', fetchMock);

    const document = await client().follow(studioHome);
    const home = resolveStudioHome(document.links);
    const me = await client().follow(home.me);
    const categories = await client().follow(home.categories);

    expect(me).toMatchObject({ subject: 'user_1', kind: 'artist' });
    expect(categories).toEqual(categoriesDocument);
  });

  it('appends the list filters and parses the artwork collection', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(artworksDocument));
    vi.stubGlobal('fetch', fetchMock);
    const home = resolveStudioHome(studioHomeDocument.links);

    const collection = await client().follow(home.artworks, {
      query: { published: 'true', categoryId: 'animals', limit: '10' },
    });

    expect(collection).toEqual(artworksDocument);
    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      'https://api.studio.example.com/artworks?published=true&categoryId=animals&limit=10',
    );
  });

  it('expands the templated artwork link and parses the work', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(artworkDocument));
    vi.stubGlobal('fetch', fetchMock);
    const home = resolveStudioHome(studioHomeDocument.links);

    const artwork = await client().follow(home.artwork, { params: { id: artworkDocument.id } });

    expect(artwork).toEqual(artworkDocument);
    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`https://api.studio.example.com/artworks/${artworkDocument.id}`);
  });

  it('sends a create body with its idempotency key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(artworkDocument, 201));
    vi.stubGlobal('fetch', fetchMock);
    const home = resolveStudioHome(studioHomeDocument.links);
    const body = { title: { ptBR: 'Guardião da Floresta', en: 'Forest Guardian' } };

    const created = await client().follow(home.createArtwork, {
      body,
      idempotencyKey: 'create-1',
    });

    expect(created).toEqual(artworkDocument);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.studio.example.com/artworks');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(body);
    const headers = init.headers as Headers;
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('Idempotency-Key')).toBe('create-1');
  });

  it('sends a patch body that keeps an explicit null and its idempotency key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(artworkDocument));
    vi.stubGlobal('fetch', fetchMock);
    const artwork = artworkSchema.parse(artworkDocument);

    await client().follow(artwork.links.update, {
      body: { version: 2, year: null },
      idempotencyKey: 'update-1',
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`https://api.studio.example.com${artwork.links.update.href}`);
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body as string)).toEqual({ version: 2, year: null });
    expect((init.headers as Headers).get('Idempotency-Key')).toBe('update-1');
  });

  it('sends the create-media body and parses the created record', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(mediaDocument, 201));
    vi.stubGlobal('fetch', fetchMock);
    const home = resolveStudioHome(studioHomeDocument.links);
    const body = { fileHash: mediaDocument.fileHash, contentType: mediaDocument.contentType };

    const created = await client().follow(home.createMedia, { body });

    expect(created).toEqual(mediaDocument);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.studio.example.com/media');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(body);
    const headers = init.headers as Headers;
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('Idempotency-Key')).toBeNull();
  });

  it('sends the testimonial purpose and parses the created record', async () => {
    const testimonialMedia = { ...mediaDocument, purpose: 'testimonial' };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(testimonialMedia, 201));
    vi.stubGlobal('fetch', fetchMock);
    const home = resolveStudioHome(studioHomeDocument.links);
    const body = {
      fileHash: mediaDocument.fileHash,
      contentType: mediaDocument.contentType,
      purpose: 'testimonial',
    };

    const created = await client().follow(home.createMedia, { body });

    expect(created).toEqual(testimonialMedia);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual(body);
  });

  it('expands the templated media link and parses the status', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(mediaDocument));
    vi.stubGlobal('fetch', fetchMock);
    const home = resolveStudioHome(studioHomeDocument.links);

    const media = await client().follow(home.media, { params: { id: mediaDocument.id } });

    expect(media).toEqual(mediaDocument);
    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`https://api.studio.example.com/media/${mediaDocument.id}`);
  });

  it('rejects a home document that does not match the contract', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ links: { me: 'not-a-link' } })),
    );

    await expect(client().follow(studioHome)).rejects.toBeInstanceOf(ZodError);
  });

  it('rejects a me response that does not match the contract', async () => {
    const me = resolveStudioHome(studioHomeDocument.links).me;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ subject: 'user_1', kind: 'robot', links: {} })),
    );

    await expect(client().follow(me)).rejects.toBeInstanceOf(ZodError);
  });

  it('throws an ApiError carrying the status, body and www-authenticate reason', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ message: 'Unauthorized' }, 401, {
        'WWW-Authenticate': 'Bearer error="invalid_token"',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const failure = await client()
      .follow({ href: '/me', rel: 'me', httpMethod: 'GET' })
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({
      status: 401,
      body: { message: 'Unauthorized' },
      wwwAuthenticate: 'Bearer error="invalid_token"',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('throws the errorFor result after a non-retryable failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({ message: 'Subject is not permitted.' }, 403, {
          'WWW-Authenticate': 'Bearer',
        }),
      ),
    );
    const mapped = new Error('Subject is not permitted.');
    const errorFor = vi.fn((_failure: ApiError) => mapped);

    const failure = await client({ errorFor })
      .follow({ href: '/me', rel: 'me', httpMethod: 'GET' })
      .catch((error: unknown) => error);

    expect(failure).toBe(mapped);
    expect(errorFor.mock.calls[0]?.[0]).toBeInstanceOf(ApiError);
    expect(errorFor).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 403,
        body: { message: 'Subject is not permitted.' },
        wwwAuthenticate: 'Bearer',
      }),
    );
  });

  it('retries a transient GET failure and returns the eventual success', async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(jsonResponse({ subject: 'user_1' }));
    vi.stubGlobal('fetch', fetchMock);

    const promise = client().follow({ href: '/me', rel: 'me', httpMethod: 'GET' });
    await vi.advanceTimersByTimeAsync(5000);

    expect(await promise).toEqual({ subject: 'user_1' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('retries before it maps a failure with errorFor', async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 429 }))
      .mockResolvedValueOnce(jsonResponse({ subject: 'user_1' }));
    vi.stubGlobal('fetch', fetchMock);
    const errorFor = vi.fn((failure: ApiError) => new Error(failure.message));

    const promise = client({ errorFor }).follow({ href: '/me', rel: 'me', httpMethod: 'GET' });
    await vi.advanceTimersByTimeAsync(5000);

    expect(await promise).toEqual({ subject: 'user_1' });
    expect(errorFor).not.toHaveBeenCalled();
  });

  it('does not retry a mutation', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status: 503 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      client().follow(
        { href: '/media', rel: 'media', httpMethod: 'POST' },
        { body: { fileHash: 'hash-1' } },
      ),
    ).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns undefined for a 204 response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));

    await expect(
      client().follow({ href: '/media', rel: 'media', httpMethod: 'POST' }),
    ).resolves.toBeUndefined();
  });
});

describe('testimonials', () => {
  it('appends the list filters and parses the testimonial collection', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(testimonialsDocument));
    vi.stubGlobal('fetch', fetchMock);
    const home = resolveStudioHome(studioHomeDocument.links);

    const collection = await client().follow(home.testimonials, {
      query: { published: 'true', limit: '10', cursor: 'next-cursor' },
    });

    expect(collection).toEqual(testimonialsDocument);
    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      'https://api.studio.example.com/testimonials?published=true&limit=10&cursor=next-cursor',
    );
  });

  it('expands the templated testimonial link and parses the testimonial', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(testimonialDocument));
    vi.stubGlobal('fetch', fetchMock);
    const home = resolveStudioHome(studioHomeDocument.links);

    const testimonial = await client().follow(home.testimonial, {
      params: { id: testimonialDocument.id },
    });

    expect(testimonial).toEqual(testimonialDocument);
    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`https://api.studio.example.com/testimonials/${testimonialDocument.id}`);
  });

  it('sends a create body with its idempotency key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(testimonialDocument, 201));
    vi.stubGlobal('fetch', fetchMock);
    const home = resolveStudioHome(studioHomeDocument.links);
    const body = { author: 'First Author', sortOrder: 0 };

    const created = await client().follow(home.createTestimonial, {
      body,
      idempotencyKey: 'create-testimonial-1',
    });

    expect(created).toEqual(testimonialDocument);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.studio.example.com/testimonials');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(body);
    const headers = init.headers as Headers;
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('Idempotency-Key')).toBe('create-testimonial-1');
  });

  it('sends a patch body that keeps an explicit null and its idempotency key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(testimonialDocument));
    vi.stubGlobal('fetch', fetchMock);
    const testimonial = testimonialSchema.parse(testimonialDocument);

    await client().follow(testimonial.links.update, {
      body: { version: testimonial.version, photoMediaId: null },
      idempotencyKey: 'update-testimonial-1',
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`https://api.studio.example.com${testimonial.links.update.href}`);
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body as string)).toEqual({
      version: testimonial.version,
      photoMediaId: null,
    });
    expect((init.headers as Headers).get('Idempotency-Key')).toBe('update-testimonial-1');
  });
});
