import { works } from './works.component.data';

describe('works data', () => {
  it('has at least one work with a unique title', () => {
    expect(works.length).toBeGreaterThan(0);
    const titles = works.map((work) => work.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('requires title, client, description, and images for every work', () => {
    for (const work of works) {
      expect(work.title.trim()).not.toBe('');
      expect(work.client.trim()).not.toBe('');
      expect(work.description.length).toBeGreaterThan(0);
      expect(work.description.every((paragraph) => paragraph.trim() !== '')).toBe(true);
      expect(work.images.length).toBeGreaterThan(0);
    }
  });

  it('uses unique compressed screenshot and thumbnail paths with alt text', () => {
    const images = works.flatMap((work) => work.images);
    const sources = images.map((image) => image.src);
    const thumbs = images.map((image) => image.thumb);

    expect(new Set(sources).size).toBe(sources.length);
    expect(new Set(thumbs).size).toBe(thumbs.length);

    for (const image of images) {
      expect(image.alt.trim()).not.toBe('');
      expect(image.src).toMatch(/^\/images\/works_[a-z0-9-]+-\d{2}\.jpg$/);
      expect(image.thumb).toBe(image.src.replace(/\.jpg$/, '-thumb.jpg'));
    }
  });

  it('uses https URLs when a public link is present', () => {
    for (const work of works) {
      if (!work.link) {
        continue;
      }
      expect(work.link.text.trim()).not.toBe('');
      expect(work.link.url.startsWith('https://')).toBe(true);
    }
  });
});
