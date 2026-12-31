import { TestBed } from '@angular/core/testing';
import { SeoService } from './seo.service';

describe('SeoService', () => {
  let service: SeoService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SeoService);
    document.head.querySelectorAll('link[rel="canonical"], script[type="application/ld+json"], meta[name="robots"]').forEach((node) => node.remove());
  });

  it('writes title, description, canonical, and Open Graph tags', () => {
    service.apply({
      title: '制作実績',
      description: '株式会社ニーモニックが手がけた制作実績です。',
      path: '/works',
    });
    expect(document.title).toBe('制作実績 | ニモニク - 株式会社ニーモニック');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      '株式会社ニーモニックが手がけた制作実績です。',
    );
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://mnemonic.co.jp/works');
    expect(document.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe('https://mnemonic.co.jp/works');
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(
      '制作実績 | ニモニク - 株式会社ニーモニック',
    );
  });

  it('builds a short excerpt from markdown', () => {
    expect(service.excerpt('これは **本文** です。')).toContain('これは');
    expect(service.excerpt('あ'.repeat(130)).endsWith('…')).toBe(true);
  });
});
