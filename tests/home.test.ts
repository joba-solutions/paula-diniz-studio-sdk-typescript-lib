import { describe, expect, it } from 'vitest';
import studioHomeDocument from './fixtures/home.json' with { type: 'json' };
import { resolveStudioHome, studioHome } from '../src/home.js';

describe('resolveStudioHome', () => {
  it('resolves the shipped home fixture to the typed entry points', () => {
    const home = resolveStudioHome(studioHomeDocument.links);

    expect(home.me).toMatchObject({ href: '/me', rel: 'me', httpMethod: 'GET' });
    expect(home.categories).toMatchObject({
      href: '/categories',
      rel: 'categories',
      httpMethod: 'GET',
    });
    expect(home.artworks).toMatchObject({
      href: '/artworks',
      rel: 'artworks',
      httpMethod: 'GET',
    });
    expect(home.artwork).toMatchObject({
      href: '/artworks/{id}',
      rel: 'artwork',
      httpMethod: 'GET',
      templated: true,
    });
    expect(home.createArtwork).toMatchObject({
      href: '/artworks',
      rel: 'create-artwork',
      httpMethod: 'POST',
    });
    expect(home.media).toMatchObject({
      href: '/media/{id}',
      rel: 'media',
      httpMethod: 'GET',
      templated: true,
    });
    expect(home.createMedia).toMatchObject({
      href: '/media',
      rel: 'create-media',
      httpMethod: 'POST',
    });
    expect(home.releases).toMatchObject({
      href: '/releases',
      rel: 'releases',
      httpMethod: 'GET',
    });
    expect(home.release).toMatchObject({
      href: '/releases/{id}',
      rel: 'release',
      httpMethod: 'GET',
      templated: true,
    });
    expect(home.createRelease).toMatchObject({
      href: '/releases',
      rel: 'create-release',
      httpMethod: 'POST',
    });
    expect(home.testimonials).toMatchObject({
      href: '/testimonials',
      rel: 'testimonials',
      httpMethod: 'GET',
    });
    expect(home.testimonial).toMatchObject({
      href: '/testimonials/{id}',
      rel: 'testimonial',
      httpMethod: 'GET',
      templated: true,
    });
    expect(home.createTestimonial).toMatchObject({
      href: '/testimonials',
      rel: 'create-testimonial',
      httpMethod: 'POST',
    });
  });

  it('advertises the thirteen entry links in order', () => {
    expect(Object.keys(studioHomeDocument.links)).toEqual([
      'me',
      'categories',
      'artworks',
      'artwork',
      'create-artwork',
      'media',
      'create-media',
      'releases',
      'release',
      'create-release',
      'testimonials',
      'testimonial',
      'create-testimonial',
    ]);
  });

  it('throws when the server drops the me link', () => {
    expect(() => resolveStudioHome({})).toThrow('home document missing link "me"');
  });

  it('throws when the server drops the categories link', () => {
    const links = { me: studioHomeDocument.links.me };

    expect(() => resolveStudioHome(links)).toThrow('home document missing link "categories"');
  });

  it('throws when the server drops the artworks link', () => {
    const links = {
      me: studioHomeDocument.links.me,
      categories: studioHomeDocument.links.categories,
    };

    expect(() => resolveStudioHome(links)).toThrow('home document missing link "artworks"');
  });

  it('throws when the server drops the artwork link', () => {
    const links = {
      me: studioHomeDocument.links.me,
      categories: studioHomeDocument.links.categories,
      artworks: studioHomeDocument.links.artworks,
    };

    expect(() => resolveStudioHome(links)).toThrow('home document missing link "artwork"');
  });

  it('throws when the server drops the create-artwork link', () => {
    const links = {
      me: studioHomeDocument.links.me,
      categories: studioHomeDocument.links.categories,
      artworks: studioHomeDocument.links.artworks,
      artwork: studioHomeDocument.links.artwork,
    };

    expect(() => resolveStudioHome(links)).toThrow('home document missing link "create-artwork"');
  });

  it('throws when the server drops the media link', () => {
    const links = {
      me: studioHomeDocument.links.me,
      categories: studioHomeDocument.links.categories,
      artworks: studioHomeDocument.links.artworks,
      artwork: studioHomeDocument.links.artwork,
      'create-artwork': studioHomeDocument.links['create-artwork'],
    };

    expect(() => resolveStudioHome(links)).toThrow('home document missing link "media"');
  });

  it('throws when the server drops the create-media link', () => {
    const links = {
      me: studioHomeDocument.links.me,
      categories: studioHomeDocument.links.categories,
      artworks: studioHomeDocument.links.artworks,
      artwork: studioHomeDocument.links.artwork,
      'create-artwork': studioHomeDocument.links['create-artwork'],
      media: studioHomeDocument.links.media,
    };

    expect(() => resolveStudioHome(links)).toThrow('home document missing link "create-media"');
  });

  it('throws when the server drops the releases link', () => {
    const links = {
      me: studioHomeDocument.links.me,
      categories: studioHomeDocument.links.categories,
      artworks: studioHomeDocument.links.artworks,
      artwork: studioHomeDocument.links.artwork,
      'create-artwork': studioHomeDocument.links['create-artwork'],
      media: studioHomeDocument.links.media,
      'create-media': studioHomeDocument.links['create-media'],
    };

    expect(() => resolveStudioHome(links)).toThrow('home document missing link "releases"');
  });

  it('throws when the server drops the release link', () => {
    const links = {
      me: studioHomeDocument.links.me,
      categories: studioHomeDocument.links.categories,
      artworks: studioHomeDocument.links.artworks,
      artwork: studioHomeDocument.links.artwork,
      'create-artwork': studioHomeDocument.links['create-artwork'],
      media: studioHomeDocument.links.media,
      'create-media': studioHomeDocument.links['create-media'],
      releases: studioHomeDocument.links.releases,
    };

    expect(() => resolveStudioHome(links)).toThrow('home document missing link "release"');
  });

  it('throws when the server drops the create-release link', () => {
    const links = {
      me: studioHomeDocument.links.me,
      categories: studioHomeDocument.links.categories,
      artworks: studioHomeDocument.links.artworks,
      artwork: studioHomeDocument.links.artwork,
      'create-artwork': studioHomeDocument.links['create-artwork'],
      media: studioHomeDocument.links.media,
      'create-media': studioHomeDocument.links['create-media'],
      releases: studioHomeDocument.links.releases,
      release: studioHomeDocument.links.release,
    };

    expect(() => resolveStudioHome(links)).toThrow('home document missing link "create-release"');
  });

  it('throws when the server drops the testimonials link', () => {
    const links = {
      me: studioHomeDocument.links.me,
      categories: studioHomeDocument.links.categories,
      artworks: studioHomeDocument.links.artworks,
      artwork: studioHomeDocument.links.artwork,
      'create-artwork': studioHomeDocument.links['create-artwork'],
      media: studioHomeDocument.links.media,
      'create-media': studioHomeDocument.links['create-media'],
      releases: studioHomeDocument.links.releases,
      release: studioHomeDocument.links.release,
      'create-release': studioHomeDocument.links['create-release'],
    };

    expect(() => resolveStudioHome(links)).toThrow('home document missing link "testimonials"');
  });

  it('throws when the server drops the testimonial link', () => {
    const links = {
      me: studioHomeDocument.links.me,
      categories: studioHomeDocument.links.categories,
      artworks: studioHomeDocument.links.artworks,
      artwork: studioHomeDocument.links.artwork,
      'create-artwork': studioHomeDocument.links['create-artwork'],
      media: studioHomeDocument.links.media,
      'create-media': studioHomeDocument.links['create-media'],
      releases: studioHomeDocument.links.releases,
      release: studioHomeDocument.links.release,
      'create-release': studioHomeDocument.links['create-release'],
      testimonials: studioHomeDocument.links.testimonials,
    };

    expect(() => resolveStudioHome(links)).toThrow('home document missing link "testimonial"');
  });

  it('throws when the server drops the create-testimonial link', () => {
    const links = {
      me: studioHomeDocument.links.me,
      categories: studioHomeDocument.links.categories,
      artworks: studioHomeDocument.links.artworks,
      artwork: studioHomeDocument.links.artwork,
      'create-artwork': studioHomeDocument.links['create-artwork'],
      media: studioHomeDocument.links.media,
      'create-media': studioHomeDocument.links['create-media'],
      releases: studioHomeDocument.links.releases,
      release: studioHomeDocument.links.release,
      'create-release': studioHomeDocument.links['create-release'],
      testimonials: studioHomeDocument.links.testimonials,
      testimonial: studioHomeDocument.links.testimonial,
    };

    expect(() => resolveStudioHome(links)).toThrow(
      'home document missing link "create-testimonial"',
    );
  });
});

describe('studioHome', () => {
  it('is the one path a client may know', () => {
    expect(studioHome).toMatchObject({ href: '/', rel: 'home', httpMethod: 'GET' });
  });
});
