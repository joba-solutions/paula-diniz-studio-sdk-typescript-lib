import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import {
  createReleaseSchema,
  releaseCollectionSchema,
  releaseSchema,
  releaseStatusSchema,
} from '../src/models.js';
import releaseDeployedUnavailable from './fixtures/release-deployed-unavailable.json' with {
  type: 'json',
};
import releaseFailed from './fixtures/release-failed.json' with { type: 'json' };
import releaseQueued from './fixtures/release-queued.json' with { type: 'json' };
import releasesDocument from './fixtures/releases.json' with { type: 'json' };

describe('releaseStatusSchema', () => {
  it('accepts the four stored release states', () => {
    for (const status of ['queued', 'building', 'deployed', 'failed']) {
      expect(releaseStatusSchema.parse(status)).toBe(status);
    }
  });

  it('rejects a status outside the stored states', () => {
    for (const status of ['unknown', 'cancelled']) {
      expect(() => releaseStatusSchema.parse(status)).toThrow(ZodError);
    }
  });
});

describe('releaseSchema', () => {
  it('parses a queued release with its snapshot key and the optional fields omitted', () => {
    expect(releaseSchema.parse(releaseQueued)).toEqual(releaseQueued);
  });

  it('parses a failed release without a snapshot key and with its failure reason', () => {
    const parsed = releaseSchema.parse(releaseFailed);

    expect(parsed).toEqual(releaseFailed);
    expect(parsed.snapshotKey).toBeUndefined();
  });

  it('parses a deployed release with the run and timestamp fields', () => {
    const deployed = {
      ...releaseQueued,
      status: 'deployed',
      githubRunId: '123456789',
      lastKnownStatus: 'completed',
      lastCheckedAt: '2026-11-12T10:05:00Z',
      deployedAt: '2026-11-12T10:04:00Z',
    };

    expect(releaseSchema.parse(deployed)).toEqual(deployed);
  });

  it('parses a deployed release when the GitHub refresh is unavailable', () => {
    const parsed = releaseSchema.parse(releaseDeployedUnavailable);

    expect(parsed).toEqual(releaseDeployedUnavailable);
    expect(parsed.status).toBe('deployed');
    expect(parsed.githubUnavailable).toBe(true);
  });

  it('rejects a non-boolean githubUnavailable', () => {
    for (const githubUnavailable of [null, 'true', 1]) {
      const malformed = { ...releaseDeployedUnavailable, githubUnavailable };

      expect(() => releaseSchema.parse(malformed)).toThrow(ZodError);
    }
  });

  it('rejects a release with an unknown status', () => {
    const malformed = { ...releaseQueued, status: 'unknown' };

    expect(() => releaseSchema.parse(malformed)).toThrow(ZodError);
  });

  it('rejects a release without the self link', () => {
    const malformed = { ...releaseQueued, links: {} };

    expect(() => releaseSchema.parse(malformed)).toThrow(ZodError);
  });
});

describe('releaseCollectionSchema', () => {
  it('parses a collection with its next page', () => {
    expect(releaseCollectionSchema.parse(releasesDocument)).toEqual(releasesDocument);
  });

  it('parses the last page without a cursor or a next link', () => {
    const lastPage = {
      releases: releasesDocument.releases,
      links: { self: releasesDocument.links.self },
    };

    expect(releaseCollectionSchema.parse(lastPage)).toEqual(lastPage);
  });

  it('rejects a collection without the self link', () => {
    const malformed = { ...releasesDocument, links: {} };

    expect(() => releaseCollectionSchema.parse(malformed)).toThrow(ZodError);
  });

  it('rejects a release that is not an object', () => {
    const malformed = { ...releasesDocument, releases: ['not-a-release'] };

    expect(() => releaseCollectionSchema.parse(malformed)).toThrow(ZodError);
  });
});

describe('createReleaseSchema', () => {
  it('accepts the empty object', () => {
    expect(createReleaseSchema.parse({})).toEqual({});
  });

  it('rejects unknown and server-owned fields', () => {
    const serverOwned = {
      id: releaseQueued.id,
      schemaVersion: releaseQueued.schemaVersion,
      snapshotKey: releaseQueued.snapshotKey,
      status: releaseQueued.status,
      createdAt: releaseQueued.createdAt,
    };

    for (const [field, value] of Object.entries(serverOwned)) {
      expect(() => createReleaseSchema.parse({ [field]: value })).toThrow(ZodError);
    }
  });
});
