# @joba/paula-diniz-studio-sdk

HATEOAS client and models for the Paula Diniz Studio API.

## Install

```bash
aws codeartifact login --tool npm --domain joba --domain-owner <ACCOUNT_ID> --repository internal --namespace @joba
npm install @joba/paula-diniz-studio-sdk
```

## Use

```ts
import { createClient, resolveStudioHome, studioHome } from '@joba/paula-diniz-studio-sdk';

const client = createClient({ base: 'https://api.example.com', getToken: async () => token });
const document = await client.follow(studioHome);
const home = resolveStudioHome(document.links);
const me = await client.follow(home.me);
const categories = await client.follow(home.categories);
const artworks = await client.follow(home.artworks, { query: { published: 'true' } });
```

The SDK parses the home document, the `/me` response, the `/categories` collection, the artwork
documents, the media records, and the release records with Zod. `resolveStudioHome` throws
`home document missing link "<rel>"` when the server drops one of `me`, `categories`, `artworks`,
`artwork`, `create-artwork`, `media`, `create-media`, `releases`, `release`, `create-release`.

## Categories

`GET /categories` returns the Studio's fixed category list. Each category carries an `id` and a
localized `slug` and `name`:

```ts
import type { Category } from '@joba/paula-diniz-studio-sdk';

const category: Category = {
  id: 'animals',
  slug: { ptBR: 'animais', en: 'animals' },
  name: { ptBR: 'Animais', en: 'Animals' },
};
```

The list is not paginated and carries no per-item links. Its only link is `links.self`.

## Artworks

The home advertises `artworks` (`GET /artworks`), `artwork` (`GET /artworks/{id}`, templated) and
`create-artwork` (`POST /artworks`). A work carries its images, metadata, tags, actor and links:

```ts
import type { Artwork } from '@joba/paula-diniz-studio-sdk';

const artwork: Artwork = {
  id: '01JX8Z5K4M6Q2R7T9V1W3Y5A7B',
  version: 3,
  published: true,
  slug: { ptBR: 'guardiao-da-floresta', en: 'forest-guardian' },
  title: { ptBR: 'Guardião da Floresta', en: 'Forest Guardian' },
  year: 2024,
  medium: { ptBR: 'óleo sobre tela', en: 'oil on canvas' },
  dimensions: { widthCm: 120, heightCm: 90 },
  categoryId: 'animals',
  description: { ptBR: 'Uma onça observa a mata.', en: 'A jaguar watches the forest.' },
  images: [
    {
      mediaId: '01JX8Z5K4M6Q2R7T9V1W3Y5A7D',
      role: 'main',
      sortOrder: 0,
      altText: { ptBR: 'Pintura de uma onça.', en: 'Painting of a jaguar.' },
    },
  ],
  sortOrder: 10,
  tags: { availability: 'available', priority: 'high' },
  createdAt: '2026-11-01T09:00:00Z',
  updatedAt: '2026-11-09T12:00:00Z',
  createdBy: { subject: 'user_1', kind: 'artist' },
  updatedBy: { subject: 'user_1', kind: 'artist' },
  links: {
    self: { href: '/artworks/01JX8Z5K4M6Q2R7T9V1W3Y5A7B', rel: 'self', httpMethod: 'GET' },
    update: { href: '/artworks/01JX8Z5K4M6Q2R7T9V1W3Y5A7B', rel: 'update', httpMethod: 'PATCH' },
  },
};
```

A collection is `{ artworks, nextCursor?, links: { self, next? } }`; the cursor and the `next`
link are omitted on the last page. Follow the templated link with the work id:

```ts
const artwork = await client.follow(home.artwork, { params: { id } });
```

`POST /artworks` creates a draft: every field is optional and the server owns the id, version,
timestamp, actor and `published`. Send an `Idempotency-Key` so a retry replays the same `201`:

```ts
import type { CreateArtwork } from '@joba/paula-diniz-studio-sdk';

const draft: CreateArtwork = { title: { ptBR: 'Sem título', en: 'Untitled' } };
const created = await client.follow(home.createArtwork, {
  body: draft,
  idempotencyKey: 'create-1',
});
```

`PATCH /artworks/{id}` is a partial merge. `version` is required. An explicit `null` clears only
`slug`, `year`, `dimensions`, `categoryId`, `exhibition` and `note`; a field left absent is not
touched:

```ts
import type { ArtworkPatch } from '@joba/paula-diniz-studio-sdk';

const patch: ArtworkPatch = { version: artwork.version, year: null };
const updated = await client.follow(artwork.links.update, {
  body: patch,
  idempotencyKey: 'update-1',
});
```

## Media

The home advertises `media` (`GET /media/{id}`, templated) and `create-media` (`POST /media`). A
media record carries the upload state and the derivatives the processor produced:

```ts
import type { Media } from '@joba/paula-diniz-studio-sdk';

const media: Media = {
  id: '01JX8Z5K4M6Q2R7T9V1W3Y5A7M',
  fileHash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
  contentType: 'image/jpeg',
  status: 'ready',
  width: 1600,
  height: 1200,
  dominantColor: '#3b4a2f',
  derivatives: [
    {
      width: 800,
      height: 600,
      format: 'webp',
      key: 'derivatives/01JX8Z5K4M6Q2R7T9V1W3Y5A7M/01JX8Z5K4M6Q2R7T9V1W3Y5A7N/800.webp',
    },
  ],
  createdAt: '2026-11-10T08:00:00Z',
  updatedAt: '2026-11-10T08:00:05Z',
  links: {
    self: {
      href: '/media/01JX8Z5K4M6Q2R7T9V1W3Y5A7M',
      rel: 'self',
      httpMethod: 'GET',
    },
  },
};
```

`status` is `pending`, `processing`, `ready`, or `failed`. `width`, `height`, `dominantColor`,
`failureReason` and `upload` are omitted until the server has them; `derivatives` is empty while
the media is pending. Read the status through the templated link:

```ts
const media = await client.follow(home.media, { params: { id } });
```

`POST /media` registers the SHA-256 of the bytes you will upload. The server owns the id, upload
id, status and keys. A new media returns an `upload` presigned POST; submit its fields to S3
directly, then poll the status link. The `fileHash` is the dedupe, so no idempotency key is sent:

```ts
import type { CreateMedia } from '@joba/paula-diniz-studio-sdk';

const create: CreateMedia = { fileHash, contentType: 'image/jpeg' };
const media = await client.follow(home.createMedia, { body: create });
```

The accepted content types are `image/jpeg`, `image/png` and `image/webp`; HEIC is converted before
upload. The SDK does not submit the S3 multipart form; that helper arrives with the first
TypeScript consumer.
