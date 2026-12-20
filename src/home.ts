import { z } from 'zod';
import { linkSchema, type Link, type WireLink } from './link.js';
import {
  artworkCollectionSchema,
  artworkSchema,
  categoryCollectionSchema,
  mediaSchema,
  meSchema,
  releaseCollectionSchema,
  releaseSchema,
  testimonialCollectionSchema,
  testimonialSchema,
  type Artwork,
  type ArtworkCollection,
  type CategoryCollection,
  type Media,
  type Me,
  type Release,
  type ReleaseCollection,
  type Testimonial,
  type TestimonialCollection,
} from './models.js';

/** The home document as the API returns it: the links the client resolves into entry points. */
export interface StudioHomeDocument {
  links: Record<string, WireLink>;
}

export const studioHomeDocumentSchema: z.ZodType<StudioHomeDocument> = z.object({
  links: z.record(z.string(), linkSchema),
});

/** The Studio's home: `/` is the one path a client may know. */
export const studioHome: Link<StudioHomeDocument> = {
  href: '/',
  rel: 'home',
  httpMethod: 'GET',
  parse: (body) => studioHomeDocumentSchema.parse(body),
};

/** The Studio's entry points, typed by what each returns. */
export interface StudioHome {
  me: Link<Me>;
  categories: Link<CategoryCollection>;
  artworks: Link<ArtworkCollection>;
  artwork: Link<Artwork>;
  createArtwork: Link<Artwork>;
  media: Link<Media>;
  createMedia: Link<Media>;
  releases: Link<ReleaseCollection>;
  release: Link<Release>;
  createRelease: Link<Release>;
  testimonials: Link<TestimonialCollection>;
  testimonial: Link<Testimonial>;
  createTestimonial: Link<Testimonial>;
}

/** Requires every link the home promises, throwing at sign-in if the server dropped one. */
export function resolveStudioHome(links: Record<string, WireLink>): StudioHome {
  const me = links.me;
  if (!me) throw new Error('home document missing link "me"');
  const categories = links.categories;
  if (!categories) throw new Error('home document missing link "categories"');
  const artworks = links.artworks;
  if (!artworks) throw new Error('home document missing link "artworks"');
  const artwork = links.artwork;
  if (!artwork) throw new Error('home document missing link "artwork"');
  const createArtwork = links['create-artwork'];
  if (!createArtwork) throw new Error('home document missing link "create-artwork"');
  const media = links.media;
  if (!media) throw new Error('home document missing link "media"');
  const createMedia = links['create-media'];
  if (!createMedia) throw new Error('home document missing link "create-media"');
  const releases = links.releases;
  if (!releases) throw new Error('home document missing link "releases"');
  const release = links.release;
  if (!release) throw new Error('home document missing link "release"');
  const createRelease = links['create-release'];
  if (!createRelease) throw new Error('home document missing link "create-release"');
  const testimonials = links.testimonials;
  if (!testimonials) throw new Error('home document missing link "testimonials"');
  const testimonial = links.testimonial;
  if (!testimonial) throw new Error('home document missing link "testimonial"');
  const createTestimonial = links['create-testimonial'];
  if (!createTestimonial) throw new Error('home document missing link "create-testimonial"');
  return {
    me: { ...me, parse: (body) => meSchema.parse(body) },
    categories: { ...categories, parse: (body) => categoryCollectionSchema.parse(body) },
    artworks: { ...artworks, parse: (body) => artworkCollectionSchema.parse(body) },
    artwork: { ...artwork, parse: (body) => artworkSchema.parse(body) },
    createArtwork: { ...createArtwork, parse: (body) => artworkSchema.parse(body) },
    media: { ...media, parse: (body) => mediaSchema.parse(body) },
    createMedia: { ...createMedia, parse: (body) => mediaSchema.parse(body) },
    releases: { ...releases, parse: (body) => releaseCollectionSchema.parse(body) },
    release: { ...release, parse: (body) => releaseSchema.parse(body) },
    createRelease: { ...createRelease, parse: (body) => releaseSchema.parse(body) },
    testimonials: {
      ...testimonials,
      parse: (body) => testimonialCollectionSchema.parse(body),
    },
    testimonial: { ...testimonial, parse: (body) => testimonialSchema.parse(body) },
    createTestimonial: {
      ...createTestimonial,
      parse: (body) => testimonialSchema.parse(body),
    },
  };
}
