import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import {
  createTestimonialSchema,
  testimonialCollectionSchema,
  testimonialPatchSchema,
  testimonialSchema,
} from '../src/models.js';
import testimonialDocument from './fixtures/testimonial.json' with { type: 'json' };
import testimonialsDocument from './fixtures/testimonials.json' with { type: 'json' };

describe('testimonialSchema', () => {
  it('parses a published testimonial with every field', () => {
    expect(testimonialSchema.parse(testimonialDocument)).toEqual(testimonialDocument);
  });

  it('parses a draft with the optional fields omitted', () => {
    const draft = testimonialsDocument.testimonials[1];

    expect(testimonialSchema.parse(draft)).toEqual(draft);
  });

  it('rejects a localized pair missing a locale', () => {
    const malformed = { ...testimonialDocument, quote: { ptBR: 'Apenas um idioma.' } };

    expect(() => testimonialSchema.parse(malformed)).toThrow(ZodError);
  });

  it('rejects a testimonial without a version', () => {
    const { version: _version, ...malformed } = testimonialDocument;

    expect(() => testimonialSchema.parse(malformed)).toThrow(ZodError);
  });

  it('rejects a negative sort order', () => {
    const malformed = { ...testimonialDocument, sortOrder: -1 };

    expect(() => testimonialSchema.parse(malformed)).toThrow(ZodError);
  });

  it('rejects a testimonial without the update link', () => {
    const malformed = { ...testimonialDocument, links: { self: testimonialDocument.links.self } };

    expect(() => testimonialSchema.parse(malformed)).toThrow(ZodError);
  });
});

describe('testimonialCollectionSchema', () => {
  it('parses a collection with its next page', () => {
    expect(testimonialCollectionSchema.parse(testimonialsDocument)).toEqual(testimonialsDocument);
  });

  it('parses the last page without a cursor or a next link', () => {
    const lastPage = {
      testimonials: testimonialsDocument.testimonials,
      links: { self: testimonialsDocument.links.self },
    };

    expect(testimonialCollectionSchema.parse(lastPage)).toEqual(lastPage);
  });

  it('rejects a collection without the self link', () => {
    const malformed = { ...testimonialsDocument, links: {} };

    expect(() => testimonialCollectionSchema.parse(malformed)).toThrow(ZodError);
  });

  it('rejects a testimonial that is not an object', () => {
    const malformed = { ...testimonialsDocument, testimonials: ['not-a-testimonial'] };

    expect(() => testimonialCollectionSchema.parse(malformed)).toThrow(ZodError);
  });
});

describe('createTestimonialSchema', () => {
  it('accepts an empty draft', () => {
    expect(createTestimonialSchema.parse({})).toEqual({});
  });

  it('accepts a draft with localized text, ids and a sort order', () => {
    const draft = {
      author: 'Author Name',
      location: { ptBR: 'São Paulo, Brasil', en: 'São Paulo, Brazil' },
      quote: {
        ptBR: 'Texto do depoimento.',
        en: 'Testimonial text.',
      },
      photoMediaId: '01JX8Z5K4M6Q2R7T9V1W3Y5A7M',
      workId: '01JX8Z5K4M6Q2R7T9V1W3Y5A7B',
      sortOrder: 1,
    };

    expect(createTestimonialSchema.parse(draft)).toEqual(draft);
  });

  it('rejects a server-owned field', () => {
    const serverOwned = {
      id: testimonialDocument.id,
      version: testimonialDocument.version,
      published: testimonialDocument.published,
      createdAt: testimonialDocument.createdAt,
      updatedAt: testimonialDocument.updatedAt,
      createdBy: testimonialDocument.createdBy,
      updatedBy: testimonialDocument.updatedBy,
      links: testimonialDocument.links,
    };

    for (const [field, value] of Object.entries(serverOwned)) {
      expect(() => createTestimonialSchema.parse({ [field]: value })).toThrow(ZodError);
    }
  });

  it('rejects an incomplete localized pair', () => {
    const malformed = { location: { ptBR: 'São Paulo, Brasil' } };

    expect(() => createTestimonialSchema.parse(malformed)).toThrow(ZodError);
  });

  it('rejects a negative or fractional sort order', () => {
    for (const sortOrder of [-1, 1.5]) {
      expect(() => createTestimonialSchema.parse({ sortOrder })).toThrow(ZodError);
    }
  });
});

describe('testimonialPatchSchema', () => {
  it('requires the version that was read', () => {
    expect(() => testimonialPatchSchema.parse({ published: true })).toThrow(ZodError);
  });

  it('keeps an explicit null distinct from an absent field', () => {
    const patch = testimonialPatchSchema.parse({ version: 2, photoMediaId: null });

    expect(patch).toHaveProperty('photoMediaId', null);
    expect(patch).not.toHaveProperty('workId');
  });

  it('accepts an explicit null on every clearable field', () => {
    const clearable = { version: 2, photoMediaId: null, workId: null };

    expect(testimonialPatchSchema.parse(clearable)).toEqual(clearable);
  });

  it('rejects an explicit null on a field that cannot be cleared', () => {
    const fields = ['published', 'author', 'location', 'quote', 'sortOrder'];

    for (const field of fields) {
      expect(() => testimonialPatchSchema.parse({ version: 2, [field]: null })).toThrow(ZodError);
    }
  });

  it('accepts the version, publish state, fields and ids', () => {
    const patch = {
      version: 2,
      published: true,
      author: 'First Author',
      location: { ptBR: 'São Paulo, Brasil', en: 'São Paulo, Brazil' },
      quote: { ptBR: 'Texto do depoimento.', en: 'Testimonial text.' },
      photoMediaId: '01JX8Z5K4M6Q2R7T9V1W3Y5A7M',
      workId: '01JX8Z5K4M6Q2R7T9V1W3Y5A7B',
      sortOrder: 0,
    };

    expect(testimonialPatchSchema.parse(patch)).toEqual(patch);
  });
});
