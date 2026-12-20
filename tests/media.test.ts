import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import { createMediaSchema, mediaSchema } from '../src/models.js';
import narrowMediaDocument from './fixtures/media-narrow.json' with { type: 'json' };
import mediaDocument from './fixtures/media.json' with { type: 'json' };

const fileHash = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';

describe('mediaSchema', () => {
  it('parses a ready media record with every standard width and format', () => {
    expect(mediaSchema.parse(mediaDocument)).toEqual(mediaDocument);
  });

  it('parses each derivative with its measured height and format in width order', () => {
    const derivatives = mediaSchema
      .parse(mediaDocument)
      .derivatives.map(({ width, height, format }) => [width, height, format]);

    expect(derivatives).toEqual([
      [400, 300, 'avif'],
      [400, 300, 'webp'],
      [400, 300, 'jpeg'],
      [800, 600, 'avif'],
      [800, 600, 'webp'],
      [800, 600, 'jpeg'],
      [1600, 1200, 'avif'],
      [1600, 1200, 'webp'],
      [1600, 1200, 'jpeg'],
      [2400, 1800, 'avif'],
      [2400, 1800, 'webp'],
      [2400, 1800, 'jpeg'],
    ]);
  });

  it('stops a narrow master at its own width', () => {
    const media = mediaSchema.parse(narrowMediaDocument);
    const derivatives = media.derivatives.map(({ width, height, format }) => [
      width,
      height,
      format,
    ]);

    expect(media.width).toBe(600);
    expect(media.height).toBe(450);
    expect(derivatives).toEqual([
      [400, 300, 'avif'],
      [400, 300, 'webp'],
      [400, 300, 'jpeg'],
      [600, 450, 'avif'],
      [600, 450, 'webp'],
      [600, 450, 'jpeg'],
    ]);
  });

  it('parses a testimonial media record', () => {
    const testimonial = { ...mediaDocument, purpose: 'testimonial' };

    expect(mediaSchema.parse(testimonial)).toEqual(testimonial);
  });

  it('rejects a record without a purpose', () => {
    const { purpose: _purpose, ...legacy } = mediaDocument;

    expect(() => mediaSchema.parse(legacy)).toThrow(ZodError);
  });

  it('rejects an unknown purpose', () => {
    const malformed = { ...mediaDocument, purpose: 'cover' };

    expect(() => mediaSchema.parse(malformed)).toThrow(ZodError);
  });

  it('parses a pending record with the optional fields omitted', () => {
    const pending = {
      id: '01JX8Z5K4M6Q2R7T9V1W3Y5A7M',
      fileHash,
      contentType: 'image/jpeg',
      purpose: 'artwork',
      status: 'pending',
      derivatives: [],
      upload: {
        url: 'https://media-originals.s3.amazonaws.com',
        fields: {
          'Content-Type': 'image/jpeg',
          key: 'originals/01JX8Z5K4M6Q2R7T9V1W3Y5A7M/01JX8Z5K4M6Q2R7T9V1W3Y5A7N.jpg',
        },
      },
      createdAt: '2026-11-10T08:00:00Z',
      updatedAt: '2026-11-10T08:00:00Z',
      links: {
        self: {
          href: '/media/01JX8Z5K4M6Q2R7T9V1W3Y5A7M',
          rel: 'self',
          httpMethod: 'GET',
        },
      },
    };

    expect(mediaSchema.parse(pending)).toEqual(pending);
  });

  it('rejects an unknown status', () => {
    const malformed = { ...mediaDocument, status: 'uploaded' };

    expect(() => mediaSchema.parse(malformed)).toThrow(ZodError);
  });

  it('rejects a derivative without a key', () => {
    const malformed = {
      ...mediaDocument,
      derivatives: [{ ...mediaDocument.derivatives[0], key: undefined }],
    };

    expect(() => mediaSchema.parse(malformed)).toThrow(ZodError);
  });

  it('rejects a derivative height that is not a positive integer', () => {
    for (const height of [undefined, 0, -1, 300.5]) {
      const malformed = {
        ...mediaDocument,
        derivatives: [{ ...mediaDocument.derivatives[0], height }],
      };

      expect(() => mediaSchema.parse(malformed)).toThrow(ZodError);
    }
  });

  it('rejects a record without the self link', () => {
    const malformed = { ...mediaDocument, links: {} };

    expect(() => mediaSchema.parse(malformed)).toThrow(ZodError);
  });
});

describe('createMediaSchema', () => {
  it('accepts every content type the API accepts', () => {
    const contentTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

    for (const contentType of contentTypes) {
      const create = { fileHash, contentType };

      expect(createMediaSchema.parse(create)).toEqual(create);
    }
  });

  it('accepts each purpose and omits an absent one', () => {
    for (const purpose of ['artwork', 'testimonial']) {
      const create = { fileHash, contentType: 'image/jpeg', purpose };

      expect(createMediaSchema.parse(create)).toEqual(create);
    }
    const omitted = { fileHash, contentType: 'image/jpeg' };

    expect(createMediaSchema.parse(omitted)).toEqual(omitted);
  });

  it('rejects an unknown purpose', () => {
    const malformed = { fileHash, contentType: 'image/jpeg', purpose: 'cover' };

    expect(() => createMediaSchema.parse(malformed)).toThrow(ZodError);
  });

  it('rejects a hash that is not 64 lowercase hex characters', () => {
    const malformed = { fileHash: 'not-a-hash', contentType: 'image/jpeg' };

    expect(() => createMediaSchema.parse(malformed)).toThrow(ZodError);
  });

  it('rejects a content type the API does not accept', () => {
    const malformed = { fileHash, contentType: 'image/gif' };

    expect(() => createMediaSchema.parse(malformed)).toThrow(ZodError);
  });

  it('rejects the artwork image fields', () => {
    const malformed = [
      { fileHash, contentType: 'image/jpeg', role: 'main' },
      { fileHash, contentType: 'image/jpeg', altText: { ptBR: 'Onça', en: 'Jaguar' } },
    ];

    for (const create of malformed) {
      expect(() => createMediaSchema.parse(create)).toThrow(ZodError);
    }
  });

  it('rejects the server-owned fields', () => {
    const serverOwned = {
      id: '01JX8Z5K4M6Q2R7T9V1W3Y5A7M',
      status: 'pending',
      uploadId: '01JX8Z5K4M6Q2R7T9V1W3Y5A7N',
      byteSize: 1024,
      createdAt: '2026-11-10T08:00:00Z',
      updatedAt: '2026-11-10T08:00:00Z',
    };

    for (const [field, value] of Object.entries(serverOwned)) {
      const malformed = { fileHash, contentType: 'image/jpeg', [field]: value };

      expect(() => createMediaSchema.parse(malformed)).toThrow(ZodError);
    }
  });
});
