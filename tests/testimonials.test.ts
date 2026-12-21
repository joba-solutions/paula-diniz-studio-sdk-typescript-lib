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

  it('requires the work id list', () => {
    const { workIds: _workIds, ...malformed } = testimonialDocument;

    expect(() => testimonialSchema.parse(malformed)).toThrow(ZodError);
    expect(() => testimonialSchema.parse({ ...testimonialDocument, workIds: null })).toThrow(
      ZodError,
    );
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
      workIds: ['01JX8Z5K4M6Q2R7T9V1W3Y5A7B', '01JX8Z5K4M6Q2R7T9V1W3Y5A7C'],
      sortOrder: 1,
    };

    expect(createTestimonialSchema.parse(draft)).toEqual(draft);
  });

  it('accepts an empty work id list', () => {
    expect(createTestimonialSchema.parse({ workIds: [] })).toEqual({ workIds: [] });
  });

  it('rejects a null work id list', () => {
    expect(() => createTestimonialSchema.parse({ workIds: null })).toThrow(ZodError);
  });

  it('rejects a work id that is not a string', () => {
    expect(() => createTestimonialSchema.parse({ workIds: [1] })).toThrow(ZodError);
  });

  it('leaves repeated work ids to the API', () => {
    const workIds = ['01JX8Z5K4M6Q2R7T9V1W3Y5A7B', '01JX8Z5K4M6Q2R7T9V1W3Y5A7B'];

    expect(createTestimonialSchema.parse({ workIds })).toEqual({ workIds });
  });

  it('rejects the legacy workId field', () => {
    expect(() => createTestimonialSchema.parse({ workId: '01JX8Z5K4M6Q2R7T9V1W3Y5A7B' })).toThrow(
      ZodError,
    );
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
    expect(patch).not.toHaveProperty('workIds');
  });

  it('replaces the work id list with an array and clears it with an empty array', () => {
    const replaced = testimonialPatchSchema.parse({
      version: 2,
      workIds: ['01JX8Z5K4M6Q2R7T9V1W3Y5A7B', '01JX8Z5K4M6Q2R7T9V1W3Y5A7C'],
    });
    const cleared = testimonialPatchSchema.parse({ version: 2, workIds: [] });

    expect(replaced).toHaveProperty('workIds', [
      '01JX8Z5K4M6Q2R7T9V1W3Y5A7B',
      '01JX8Z5K4M6Q2R7T9V1W3Y5A7C',
    ]);
    expect(cleared).toHaveProperty('workIds', []);
  });

  it('rejects an explicit null on a field that cannot be cleared', () => {
    const fields = ['published', 'author', 'location', 'quote', 'workIds', 'sortOrder'];

    for (const field of fields) {
      expect(() => testimonialPatchSchema.parse({ version: 2, [field]: null })).toThrow(ZodError);
    }
  });

  it('rejects a work id that is not a string and the legacy workId field', () => {
    expect(() => testimonialPatchSchema.parse({ version: 2, workIds: [1] })).toThrow(ZodError);
    expect(() =>
      testimonialPatchSchema.parse({ version: 2, workId: '01JX8Z5K4M6Q2R7T9V1W3Y5A7B' }),
    ).toThrow(ZodError);
  });

  it('leaves repeated work ids to the API', () => {
    const patch = {
      version: 2,
      workIds: ['01JX8Z5K4M6Q2R7T9V1W3Y5A7B', '01JX8Z5K4M6Q2R7T9V1W3Y5A7B'],
    };

    expect(testimonialPatchSchema.parse(patch)).toEqual(patch);
  });

  it('accepts the version, publish state, fields and ids', () => {
    const patch = {
      version: 2,
      published: true,
      author: 'First Author',
      location: { ptBR: 'São Paulo, Brasil', en: 'São Paulo, Brazil' },
      quote: { ptBR: 'Texto do depoimento.', en: 'Testimonial text.' },
      photoMediaId: '01JX8Z5K4M6Q2R7T9V1W3Y5A7M',
      workIds: ['01JX8Z5K4M6Q2R7T9V1W3Y5A7B'],
      sortOrder: 0,
    };

    expect(testimonialPatchSchema.parse(patch)).toEqual(patch);
  });
});
