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
documents, the media records, the release records, and the testimonial documents with Zod.
`resolveStudioHome` throws `home document missing link "<rel>"` when the server drops one of `me`,
`categories`, `artworks`, `artwork`, `create-artwork`, `media`, `create-media`, `releases`,
`release`, `create-release`, `testimonials`, `testimonial`, `create-testimonial`.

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
  purpose: 'artwork',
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

`purpose` is `artwork` or `testimonial`; the server returns it, resolving older records to
`artwork`. Artwork images keep their colour, and testimonial photos are rendered in black and white.
`status` is `pending`, `processing`, `ready`, or `failed`. `width`, `height`, `dominantColor`,
`failureReason` and `upload` are omitted until the server has them; `derivatives` is empty while
the media is pending. Read the status through the templated link:

```ts
const media = await client.follow(home.media, { params: { id } });
```

`POST /media` registers the SHA-256 of the bytes you will upload. The server owns the id, upload
id, status and keys. A new media returns an `upload` presigned POST; submit its fields to S3
directly, then poll the status link. The `fileHash` is the dedupe, so no idempotency key is sent.
`purpose` is optional; omit it to keep the server's `artwork` default:

```ts
import type { CreateMedia } from '@joba/paula-diniz-studio-sdk';

const create: CreateMedia = {
  fileHash,
  contentType: 'image/jpeg',
  purpose: 'testimonial',
};
const media = await client.follow(home.createMedia, { body: create });
```

The accepted content types are `image/jpeg`, `image/png`, `image/webp`, `image/heic` and
`image/heif`; HEIC and HEIF originals are uploaded as they are and decoded by the processor. The
SDK does not submit the S3 multipart form; that helper arrives with the first TypeScript consumer.

## Testimonials

The home advertises `testimonials` (`GET /testimonials`), `testimonial` (`GET /testimonials/{id}`,
templated) and `create-testimonial` (`POST /testimonials`). A testimonial carries its author,
localized location and quote, an optional photo media id, an ordered list of work ids, sort
order, actors and links:

```ts
import type { Testimonial } from '@joba/paula-diniz-studio-sdk';

const testimonial: Testimonial = {
  id: '01JX8Z5K4M6Q2R7T9V1W3Y5A7T',
  version: 2,
  published: true,
  author: 'First Author',
  location: { ptBR: 'São Paulo, Brasil', en: 'São Paulo, Brazil' },
  quote: {
    ptBR: 'A obra chegou e transformou o ambiente.',
    en: 'The work arrived and transformed the room.',
  },
  photoMediaId: '01JX8Z5K4M6Q2R7T9V1W3Y5A7M',
  workIds: ['01JX8Z5K4M6Q2R7T9V1W3Y5A7B', '01JX8Z5K4M6Q2R7T9V1W3Y5A7C'],
  sortOrder: 0,
  createdAt: '2026-12-01T09:00:00Z',
  updatedAt: '2026-12-09T12:00:00Z',
  createdBy: { subject: 'user_1', kind: 'artist' },
  updatedBy: { subject: 'user_1', kind: 'artist' },
  links: {
    self: { href: '/testimonials/01JX8Z5K4M6Q2R7T9V1W3Y5A7T', rel: 'self', httpMethod: 'GET' },
    update: {
      href: '/testimonials/01JX8Z5K4M6Q2R7T9V1W3Y5A7T',
      rel: 'update',
      httpMethod: 'PATCH',
    },
  },
};
```

A testimonial response always carries `workIds`; `[]` means no works. The SDK validates the shape
only, an array of strings: the API owns ULID format and distinctness, rejecting an id that is not
a 26-character ULID or a repeated id with `400`.

A collection is `{ testimonials, nextCursor?, links: { self, next? } }`; the cursor and the
`next` link are omitted on the last page. Follow the collection link with the list filters and the
templated link with the testimonial id:

```ts
const page = await client.follow(home.testimonials, {
  query: { published: 'true', limit: '20' },
});
const fetched = await client.follow(home.testimonial, { params: { id } });
```

`POST /testimonials` creates a draft with version 1 and `published: false`. Every field is optional
on a draft, and the server defaults `workIds` to `[]`. `author`, `location` and `quote` are
validated when the testimonial is published, along with the existence of every referenced artwork:
a malformed or repeated work id is rejected with `400`, and publishing with an id that is not an
existing artwork fails with `422` naming the missing ids. Send an `Idempotency-Key` so a retry
replays the same `201`:

```ts
import type { CreateTestimonial } from '@joba/paula-diniz-studio-sdk';

const draft: CreateTestimonial = {
  author: 'Author Name',
  location: { ptBR: 'São Paulo, Brasil', en: 'São Paulo, Brazil' },
  quote: { ptBR: 'Texto do depoimento.', en: 'Testimonial text.' },
  workIds: ['01JX8Z5K4M6Q2R7T9V1W3Y5A7B'],
};
const created = await client.follow(home.createTestimonial, {
  body: draft,
  idempotencyKey: 'testimonial-1',
});
```

`PATCH /testimonials/{id}` is a partial merge. `version` is required. An explicit `null` clears
`photoMediaId` while `workIds` cannot be `null`; a field left absent is not touched. `workIds`
replaces the whole list when present, and an empty array clears it:

```ts
import type { TestimonialPatch } from '@joba/paula-diniz-studio-sdk';

const patch: TestimonialPatch = { version: created.version, photoMediaId: null };
const updated = await client.follow(created.links.update, {
  body: patch,
  idempotencyKey: 'testimonial-2',
});
```
