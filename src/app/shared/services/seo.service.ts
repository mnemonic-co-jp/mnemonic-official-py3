import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';

export const SITE_ORIGIN = 'https://mnemonic.co.jp';
export const BASE_TITLE = 'ニモニク - 株式会社ニーモニック';
export const DEFAULT_DESCRIPTION = '株式会社ニーモニックは、小林宗明が代表をつとめる小さな開発会社です。ウェブサイト制作とシステム開発を手がけています。';
const OG_IMAGE = `${SITE_ORIGIN}/images/ogimage-1200x630.png`;

export interface SeoInput {
  title?: string;
  description?: string;
  path: string;
  ogType?: string;
  robots?: string | null;
  jsonLd?: Record<string, unknown>[];
}

@Injectable({
  providedIn: 'root',
})
export class SeoService {
  private document = inject(DOCUMENT);
  private title = inject(Title);
  private meta = inject(Meta);

  apply(input: SeoInput): void {
    const pageTitle = input.title ? `${input.title} | ${BASE_TITLE}` : BASE_TITLE;
    const description = input.description || DEFAULT_DESCRIPTION;
    const canonical = this.canonicalUrl(input.path);
    const ogType = input.ogType || 'website';
    this.title.setTitle(pageTitle);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: pageTitle });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: canonical });
    this.meta.updateTag({ property: 'og:type', content: ogType });
    this.meta.updateTag({ property: 'og:image', content: OG_IMAGE });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: pageTitle });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:image', content: OG_IMAGE });
    this.setCanonical(canonical);
    if (input.robots) {
      this.meta.updateTag({ name: 'robots', content: input.robots });
    } else {
      this.meta.removeTag('name="robots"');
    }
    this.setJsonLd(input.jsonLd ?? [this.organizationJsonLd()]);
  }

  excerpt(value: string, limit = 120): string {
    const text = value.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`]+`/g, ' ').replace(/!\[[^\]]*\]\([^)]+\)/g, ' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[#>*_~-]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (text.length <= limit) {
      return text;
    }
    return `${text.slice(0, limit).trim()}…`;
  }

  organizationJsonLd(): Record<string, unknown> {
    return {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: '株式会社ニーモニック',
      url: SITE_ORIGIN,
      logo: `${SITE_ORIGIN}/images/logo.png`,
      founder: {
        '@type': 'Person',
        name: '小林宗明'
      }
    };
  }

  blogPostingJsonLd(entry: { id: number; title: string; date: string; tags?: string[]; body?: string }): Record<string, unknown> {
    const canonical = `${SITE_ORIGIN}/blog/${entry.id}`;
    const description = this.excerpt(entry.body || '') || `${entry.title} | 株式会社ニーモニックの技術ブログ`;
    return {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: entry.title,
      description,
      datePublished: entry.date,
      url: canonical,
      mainEntityOfPage: canonical,
      keywords: entry.tags ?? [],
      author: {
        '@type': 'Organization',
        name: '株式会社ニーモニック'
      },
      publisher: {
        '@type': 'Organization',
        name: '株式会社ニーモニック',
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_ORIGIN}/images/logo.png`
        }
      }
    };
  }

  private canonicalUrl(path: string): string {
    const [pathname, query] = path.split('?');
    const normalized = pathname.replace(/\/$/, '') || '/';
    if (normalized === '/') {
      return SITE_ORIGIN;
    }
    return query ? `${SITE_ORIGIN}${normalized}?${query}` : `${SITE_ORIGIN}${normalized}`;
  }

  private setCanonical(href: string): void {
    let link = this.document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }

  private setJsonLd(items: Record<string, unknown>[]): void {
    this.document.querySelectorAll('script[type="application/ld+json"]').forEach((node) => node.remove());
    for (const item of items) {
      const script = this.document.createElement('script');
      script.type = 'application/ld+json';
      script.text = JSON.stringify(item);
      this.document.head.appendChild(script);
    }
  }
}
