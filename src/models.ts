import { z } from 'zod';
import { linkSchema, type Link } from './link.js';

/** The only caller the Studio API admits: the artist's Clerk user. */
export const actorKindSchema = z.enum(['artist']);
export type ActorKind = z.infer<typeof actorKindSchema>;

/** The verified caller, as `GET /me` returns it. */
export interface Me {
  subject: string;
  kind: ActorKind;
  links: { self: Link<Me> };
}

export const meSchema: z.ZodType<Me> = z.object({
  subject: z.string(),
  kind: actorKindSchema,
  links: z.object({ self: linkSchema }),
});

/** A text in both site locales, as every localized field is sent. */
export interface LocalizedText {
  ptBR: string;
  en: string;
}

export const localizedTextSchema: z.ZodType<LocalizedText> = z.object({
  ptBR: z.string(),
  en: z.string(),
});

/** One of the Studio's fixed artwork categories. */
export interface Category {
  id: string;
  slug: LocalizedText;
  name: LocalizedText;
}

export const categorySchema: z.ZodType<Category> = z.object({
  id: z.string(),
  slug: localizedTextSchema,
  name: localizedTextSchema,
});

/** The fixed category list: not paginated, with no per-item links. */
export interface CategoryCollection {
  categories: Category[];
  links: { self: Link<CategoryCollection> };
}

export const categoryCollectionSchema: z.ZodType<CategoryCollection> = z.object({
  categories: z.array(categorySchema),
  links: z.object({ self: linkSchema }),
});

/** The role an artwork image plays. */
export type ImageRole = 'main' | 'detail' | 'process' | 'room';

export const imageRoleSchema: z.ZodType<ImageRole> = z.enum(['main', 'detail', 'process', 'room']);

/** One image attached to an artwork, referencing a media record. Alt text is optional until the work is published. */
export interface ArtworkImage {
  mediaId: string;
  role: ImageRole;
  sortOrder: number;
  altText?: LocalizedText | undefined;
}

export const artworkImageSchema: z.ZodType<ArtworkImage> = z.object({
  mediaId: z.string(),
  role: imageRoleSchema,
  sortOrder: z.number().int().min(0),
  altText: localizedTextSchema.optional(),
});

/** The physical size of a work, in centimetres. */
export interface Dimensions {
  widthCm: number;
  heightCm: number;
  depthCm?: number | undefined;
}

export const dimensionsSchema: z.ZodType<Dimensions> = z.object({
  widthCm: z.number().positive(),
  heightCm: z.number().positive(),
  depthCm: z.number().positive().optional(),
});

/** The exhibition a work appeared in. */
export interface Exhibition {
  label: string;
  text: LocalizedText;
}

export const exhibitionSchema: z.ZodType<Exhibition> = z.object({
  label: z.string(),
  text: localizedTextSchema,
});

/** A verified user, as the store records who created and last updated a work. */
export interface Actor {
  subject: string;
  kind: ActorKind;
}

export const actorSchema: z.ZodType<Actor> = z.object({
  subject: z.string(),
  kind: actorKindSchema,
});

/** A Studio artwork, as the API returns it. Nulls are omitted on the wire. */
export interface Artwork {
  id: string;
  version: number;
  published: boolean;
  slug?: LocalizedText | undefined;
  title?: LocalizedText | undefined;
  year?: number | undefined;
  medium?: LocalizedText | undefined;
  dimensions?: Dimensions | undefined;
  categoryId?: string | undefined;
  description?: LocalizedText | undefined;
  images: ArtworkImage[];
  sortOrder: number;
  tags: Record<string, string>;
  exhibition?: Exhibition | undefined;
  note?: LocalizedText | undefined;
  createdAt: string;
  updatedAt: string;
  createdBy: Actor;
  updatedBy: Actor;
  links: { self: Link<Artwork>; update: Link<Artwork> };
}

export const artworkSchema: z.ZodType<Artwork> = z.object({
  id: z.string(),
  version: z.number().int().min(1),
  published: z.boolean(),
  slug: localizedTextSchema.optional(),
  title: localizedTextSchema.optional(),
  year: z.number().int().optional(),
  medium: localizedTextSchema.optional(),
  dimensions: dimensionsSchema.optional(),
  categoryId: z.string().optional(),
  description: localizedTextSchema.optional(),
  images: z.array(artworkImageSchema),
  sortOrder: z.number().int().min(0),
  tags: z.record(z.string(), z.string()),
  exhibition: exhibitionSchema.optional(),
  note: localizedTextSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  createdBy: actorSchema,
  updatedBy: actorSchema,
  links: z.object({ self: linkSchema, update: linkSchema }),
});

/** One page of artworks; the cursor and the `next` link are omitted on the last page. */
export interface ArtworkCollection {
  artworks: Artwork[];
  nextCursor?: string | undefined;
  links: { self: Link<ArtworkCollection>; next?: Link<ArtworkCollection> | undefined };
}

export const artworkCollectionSchema: z.ZodType<ArtworkCollection> = z.object({
  artworks: z.array(artworkSchema),
  nextCursor: z.string().optional(),
  links: z.object({ self: linkSchema, next: linkSchema.optional() }),
});

/** The fields a caller may send on create; the server owns the id, version, actor and publish state. */
export interface CreateArtwork {
  slug?: LocalizedText | null | undefined;
  title?: LocalizedText | undefined;
  year?: number | null | undefined;
  medium?: LocalizedText | undefined;
  dimensions?: Dimensions | null | undefined;
  categoryId?: string | null | undefined;
  description?: LocalizedText | undefined;
  images?: ArtworkImage[] | undefined;
  sortOrder?: number | undefined;
  tags?: Record<string, string> | undefined;
  exhibition?: Exhibition | null | undefined;
  note?: LocalizedText | null | undefined;
}

const artworkDraftShape = {
  slug: localizedTextSchema.nullable().optional(),
  title: localizedTextSchema.optional(),
  year: z.number().int().nullable().optional(),
  medium: localizedTextSchema.optional(),
  dimensions: dimensionsSchema.nullable().optional(),
  categoryId: z.string().nullable().optional(),
  description: localizedTextSchema.optional(),
  images: z.array(artworkImageSchema).optional(),
  sortOrder: z.number().int().min(0).optional(),
  tags: z.record(z.string(), z.string()).optional(),
  exhibition: exhibitionSchema.nullable().optional(),
  note: localizedTextSchema.nullable().optional(),
} satisfies z.ZodRawShape;

export const createArtworkSchema: z.ZodType<CreateArtwork> = z.strictObject(artworkDraftShape);

/** A partial artwork write: `version` is the version read, and `null` clears a clearable field. */
export interface ArtworkPatch extends CreateArtwork {
  version: number;
  published?: boolean | undefined;
}

export const artworkPatchSchema: z.ZodType<ArtworkPatch> = z.strictObject({
  ...artworkDraftShape,
  version: z.number().int().min(1),
  published: z.boolean().optional(),
});

/** The processing state of a media upload. `uploaded` is not a state: the S3 event is the proof. */
export type MediaStatus = 'pending' | 'processing' | 'ready' | 'failed';

export const mediaStatusSchema: z.ZodType<MediaStatus> = z.enum([
  'pending',
  'processing',
  'ready',
  'failed',
]);

/** What the media is for: artwork images keep their colour and testimonial photos render in black and white. */
export type MediaPurpose = 'artwork' | 'testimonial';

export const mediaPurposeSchema: z.ZodType<MediaPurpose> = z.enum(['artwork', 'testimonial']);

/** The content types the media API accepts; HEIC and HEIF are decoded by the processor. */
export type MediaContentType =
  'image/jpeg' | 'image/png' | 'image/webp' | 'image/heic' | 'image/heif';

export const mediaContentTypeSchema: z.ZodType<MediaContentType> = z.enum([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

/** The format of one processed rendition. */
export type DerivativeFormat = 'avif' | 'webp' | 'jpeg';

export const derivativeFormatSchema: z.ZodType<DerivativeFormat> = z.enum(['avif', 'webp', 'jpeg']);

/**
 * One processed rendition of a media original. Width and height are measured; the key is immutable
 * per upload.
 */
export interface MediaDerivative {
  width: number;
  height: number;
  format: DerivativeFormat;
  key: string;
}

export const mediaDerivativeSchema: z.ZodType<MediaDerivative> = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  format: derivativeFormatSchema,
  key: z.string(),
});

/** A presigned POST the client submits directly to S3: every signed field first, then the file. */
export interface MediaUpload {
  url: string;
  fields: Record<string, string>;
}

export const mediaUploadSchema: z.ZodType<MediaUpload> = z.object({
  url: z.string(),
  fields: z.record(z.string(), z.string()),
});

/** A Studio media record, as the API returns it. Nulls are omitted on the wire. */
export interface Media {
  id: string;
  fileHash: string;
  contentType: MediaContentType;
  purpose: MediaPurpose;
  status: MediaStatus;
  width?: number | undefined;
  height?: number | undefined;
  dominantColor?: string | undefined;
  derivatives: MediaDerivative[];
  failureReason?: string | undefined;
  upload?: MediaUpload | undefined;
  createdAt: string;
  updatedAt: string;
  links: { self: Link<Media> };
}

export const mediaSchema: z.ZodType<Media> = z.object({
  id: z.string(),
  fileHash: z.string(),
  contentType: mediaContentTypeSchema,
  purpose: mediaPurposeSchema,
  status: mediaStatusSchema,
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  dominantColor: z.string().optional(),
  derivatives: z.array(mediaDerivativeSchema),
  failureReason: z.string().optional(),
  upload: mediaUploadSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  links: z.object({ self: linkSchema }),
});

/** The fields a caller may send on create; the server owns the id, upload id, and storage keys. */
export interface CreateMedia {
  fileHash: string;
  contentType: MediaContentType;
  purpose?: MediaPurpose | undefined;
}

/** SHA-256 of the file bytes the client will upload. */
const mediaFileHashSchema = z.string().regex(/^[0-9a-f]{64}$/);

export const createMediaSchema: z.ZodType<CreateMedia> = z.strictObject({
  fileHash: mediaFileHashSchema,
  contentType: mediaContentTypeSchema,
  purpose: mediaPurposeSchema.optional(),
});

/** The build state of a release. */
export type ReleaseStatus = 'queued' | 'building' | 'deployed' | 'failed';

export const releaseStatusSchema: z.ZodType<ReleaseStatus> = z.enum([
  'queued',
  'building',
  'deployed',
  'failed',
]);

/** A Studio release, as the API returns it. Nulls are omitted on the wire. */
export interface Release {
  id: string;
  schemaVersion: number;
  snapshotKey?: string | undefined;
  status: ReleaseStatus;
  githubUnavailable?: boolean | undefined;
  githubRunId?: string | undefined;
  lastKnownStatus?: string | undefined;
  lastCheckedAt?: string | undefined;
  failureReason?: string | undefined;
  createdAt: string;
  deployedAt?: string | undefined;
  links: { self: Link<Release> };
}

export const releaseSchema: z.ZodType<Release> = z.object({
  id: z.string(),
  schemaVersion: z.number().int().min(1),
  snapshotKey: z.string().optional(),
  status: releaseStatusSchema,
  githubUnavailable: z.boolean().optional(),
  githubRunId: z.string().optional(),
  lastKnownStatus: z.string().optional(),
  lastCheckedAt: z.string().optional(),
  failureReason: z.string().optional(),
  createdAt: z.string(),
  deployedAt: z.string().optional(),
  links: z.object({ self: linkSchema }),
});

/** One page of releases; the cursor and the `next` link are omitted on the last page. */
export interface ReleaseCollection {
  releases: Release[];
  nextCursor?: string | undefined;
  links: { self: Link<ReleaseCollection>; next?: Link<ReleaseCollection> | undefined };
}

export const releaseCollectionSchema: z.ZodType<ReleaseCollection> = z.object({
  releases: z.array(releaseSchema),
  nextCursor: z.string().optional(),
  links: z.object({ self: linkSchema, next: linkSchema.optional() }),
});

/** The create body is the empty object; the server owns every release field. */
export type CreateRelease = Record<string, never>;

export const createReleaseSchema: z.ZodType<CreateRelease> = z.strictObject({});

/** A Studio testimonial, as the API returns it. Nulls are omitted on the wire. */
export interface Testimonial {
  id: string;
  version: number;
  published: boolean;
  author?: string | undefined;
  location?: LocalizedText | undefined;
  quote?: LocalizedText | undefined;
  photoMediaId?: string | undefined;
  workIds: string[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  createdBy: Actor;
  updatedBy: Actor;
  links: { self: Link<Testimonial>; update: Link<Testimonial> };
}

export const testimonialSchema: z.ZodType<Testimonial> = z.object({
  id: z.string(),
  version: z.number().int().min(1),
  published: z.boolean(),
  author: z.string().optional(),
  location: localizedTextSchema.optional(),
  quote: localizedTextSchema.optional(),
  photoMediaId: z.string().optional(),
  workIds: z.array(z.string()),
  sortOrder: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
  createdBy: actorSchema,
  updatedBy: actorSchema,
  links: z.object({ self: linkSchema, update: linkSchema }),
});

/** One page of testimonials; the cursor and the `next` link are omitted on the last page. */
export interface TestimonialCollection {
  testimonials: Testimonial[];
  nextCursor?: string | undefined;
  links: { self: Link<TestimonialCollection>; next?: Link<TestimonialCollection> | undefined };
}

export const testimonialCollectionSchema: z.ZodType<TestimonialCollection> = z.object({
  testimonials: z.array(testimonialSchema),
  nextCursor: z.string().optional(),
  links: z.object({ self: linkSchema, next: linkSchema.optional() }),
});

/** The fields a caller may send on create; the server owns the id, version, actor and publish state. */
export interface CreateTestimonial {
  author?: string | undefined;
  location?: LocalizedText | undefined;
  quote?: LocalizedText | undefined;
  photoMediaId?: string | null | undefined;
  workIds?: string[] | undefined;
  sortOrder?: number | undefined;
}

const testimonialDraftShape = {
  author: z.string().optional(),
  location: localizedTextSchema.optional(),
  quote: localizedTextSchema.optional(),
  photoMediaId: z.string().nullable().optional(),
  workIds: z.array(z.string()).optional(),
  sortOrder: z.number().int().min(0).optional(),
} satisfies z.ZodRawShape;

export const createTestimonialSchema: z.ZodType<CreateTestimonial> =
  z.strictObject(testimonialDraftShape);

/**
 * A partial testimonial write: `version` is the version read, `null` clears `photoMediaId`, an
 * absent `workIds` stays, an array replaces the list, and `[]` clears it.
 */
export interface TestimonialPatch extends CreateTestimonial {
  version: number;
  published?: boolean | undefined;
}

export const testimonialPatchSchema: z.ZodType<TestimonialPatch> = z.strictObject({
  ...testimonialDraftShape,
  version: z.number().int().min(1),
  published: z.boolean().optional(),
});
