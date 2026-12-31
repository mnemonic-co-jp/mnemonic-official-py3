import json
import os
import re
from html import escape
from pathlib import Path
from urllib.parse import urlencode

SITE_ORIGIN = 'https://mnemonic.co.jp'
BASE_TITLE = 'ニモニク - 株式会社ニーモニック'
DEFAULT_DESCRIPTION = '株式会社ニーモニックは、小林宗明が代表をつとめる小さな開発会社です。ウェブサイト制作とシステム開発を手がけています。'
OG_IMAGE = f'{SITE_ORIGIN}/images/ogimage-1200x630.png'
INDEX_HTML_PATH = Path(__file__).resolve().parent / 'dist/mnemonic-official-py3/browser/index.html'

PAGE_META = {
    '/': {
        'title': BASE_TITLE,
        'description': DEFAULT_DESCRIPTION,
        'og_type': 'website',
    },
    '/about': {
        'title': f'ニーモニックについて | {BASE_TITLE}',
        'description': '株式会社ニーモニックの会社概要と、代表取締役・小林宗明のプロフィールです。',
        'og_type': 'website',
    },
    '/works': {
        'title': f'制作実績 | {BASE_TITLE}',
        'description': '太陽光発電所オーナー向けポータルや認証システムなど、株式会社ニーモニックが手がけた制作実績です。',
        'og_type': 'website',
    },
    '/blog': {
        'title': f'ブログ記事一覧 | {BASE_TITLE}',
        'description': '業務でつまずいた技術的な問題と、その解決の記録です。株式会社ニーモニックの技術ブログ。',
        'og_type': 'website',
    },
    '/inquiry': {
        'title': f'お問い合わせ | {BASE_TITLE}',
        'description': 'ウェブサイト制作やシステム開発のご相談は、株式会社ニーモニックのお問い合わせフォームからどうぞ。',
        'og_type': 'website',
    },
}

STATIC_SITEMAP_PATHS = ['/', '/about', '/works', '/blog', '/inquiry', '/lp/']

index_html_cache: dict[str, str | float] = {'mtime': 0, 'html': ''}


def load_index_html() -> str:
    mtime = INDEX_HTML_PATH.stat().st_mtime
    if index_html_cache['html'] and index_html_cache['mtime'] == mtime:
        return str(index_html_cache['html'])
    html = INDEX_HTML_PATH.read_text(encoding='utf-8')
    index_html_cache['mtime'] = mtime
    index_html_cache['html'] = html
    return html


def canonical_host_redirect(host: str, path: str, query: str) -> str | None:
    hostname = host.split(':')[0].lower()
    if hostname != 'www.mnemonic.co.jp':
        return None
    target = f'{SITE_ORIGIN}{path or "/"}'
    if query:
        target = f'{target}?{query}'
    return target


def legacy_redirect(path: str) -> str | None:
    normalized = path.rstrip('/') or '/'
    if normalized == '/page/about':
        return '/about'
    if path == '/lp':
        return '/lp/'
    if path != '/' and path.endswith('/') and not path.startswith('/lp/'):
        return path.rstrip('/') or '/'
    return None


def excerpt_text(value: str, limit: int = 120) -> str:
    text = re.sub(r'```.*?```', ' ', value or '', flags=re.S)
    text = re.sub(r'`[^`]+`', ' ', text)
    text = re.sub(r'!\[[^\]]*\]\([^)]+\)', ' ', text)
    text = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', text)
    text = re.sub(r'[#>*_~-]+', ' ', text)
    text = ' '.join(text.split())
    if len(text) <= limit:
        return text
    return text[:limit].rstrip() + '…'


def blog_page_number(query: dict[str, list[str]]) -> int:
    raw = (query.get('page') or ['1'])[0]
    try:
        page = int(raw)
    except ValueError:
        return 1
    return page if page > 0 else 1


def page_seo(path: str, query: dict[str, list[str]] | None = None, entry: dict | None = None) -> dict:
    query = query or {}
    normalized = path.rstrip('/') or '/'
    robots = None
    json_ld: list[dict] = [organization_json_ld()]
    if normalized.startswith('/admin'):
        return {
            'title': f'管理画面 | {BASE_TITLE}',
            'description': DEFAULT_DESCRIPTION,
            'canonical': f'{SITE_ORIGIN}{normalized}',
            'og_type': 'website',
            'robots': 'noindex, nofollow',
            'json_ld': [],
        }
    preview_match = re.fullmatch(r'/blog/(\d+)/preview', normalized)
    if preview_match:
        return {
            'title': f'ブログ記事プレビュー | {BASE_TITLE}',
            'description': DEFAULT_DESCRIPTION,
            'canonical': f'{SITE_ORIGIN}{normalized}',
            'og_type': 'article',
            'robots': 'noindex, nofollow',
            'json_ld': [],
        }
    blog_match = re.fullmatch(r'/blog/(\d+)', normalized)
    if blog_match:
        if not entry:
            return {
                'title': f'ページが見つかりません | {BASE_TITLE}',
                'description': DEFAULT_DESCRIPTION,
                'canonical': f'{SITE_ORIGIN}{normalized}',
                'og_type': 'website',
                'robots': None,
                'json_ld': json_ld,
            }
        description = excerpt_text(entry.get('body') or '') or f'{entry["title"]} | 株式会社ニーモニックの技術ブログ'
        canonical = f'{SITE_ORIGIN}/blog/{entry["id"]}'
        json_ld.append(blog_posting_json_ld(entry, canonical, description))
        return {
            'title': f'ブログ記事: {entry["title"]} | {BASE_TITLE}',
            'description': description,
            'canonical': canonical,
            'og_type': 'article',
            'robots': None,
            'json_ld': json_ld,
        }
    if normalized == '/blog':
        page = blog_page_number(query)
        meta = PAGE_META['/blog']
        title = meta['title'] if page == 1 else f'ブログ記事一覧（{page}ページ目） | {BASE_TITLE}'
        canonical = f'{SITE_ORIGIN}/blog' if page == 1 else f'{SITE_ORIGIN}/blog?{urlencode({"page": page})}'
        return {
            'title': title,
            'description': meta['description'],
            'canonical': canonical,
            'og_type': meta['og_type'],
            'robots': robots,
            'json_ld': json_ld,
        }
    if normalized in PAGE_META:
        meta = PAGE_META[normalized]
        canonical = SITE_ORIGIN if normalized == '/' else f'{SITE_ORIGIN}{normalized}'
        return {
            'title': meta['title'],
            'description': meta['description'],
            'canonical': canonical,
            'og_type': meta['og_type'],
            'robots': robots,
            'json_ld': json_ld,
        }
    return {
        'title': f'ページが見つかりません | {BASE_TITLE}',
        'description': DEFAULT_DESCRIPTION,
        'canonical': f'{SITE_ORIGIN}{normalized}',
        'og_type': 'website',
        'robots': None,
        'json_ld': json_ld,
    }


def organization_json_ld() -> dict:
    return {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        'name': '株式会社ニーモニック',
        'url': SITE_ORIGIN,
        'logo': f'{SITE_ORIGIN}/images/logo.png',
        'founder': {
            '@type': 'Person',
            'name': '小林宗明',
        },
    }


def blog_posting_json_ld(entry: dict, canonical: str, description: str) -> dict:
    data = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        'headline': entry['title'],
        'description': description,
        'url': canonical,
        'mainEntityOfPage': canonical,
        'author': {
            '@type': 'Organization',
            'name': '株式会社ニーモニック',
        },
        'publisher': {
            '@type': 'Organization',
            'name': '株式会社ニーモニック',
            'logo': {
                '@type': 'ImageObject',
                'url': f'{SITE_ORIGIN}/images/logo.png',
            },
        },
    }
    if entry.get('date'):
        data['datePublished'] = entry['date']
    if entry.get('tags'):
        data['keywords'] = entry['tags']
    return data


def replace_title(html: str, title: str) -> str:
    return re.sub(r'<title>.*?</title>', f'<title>{escape(title)}</title>', html, count=1, flags=re.S)


def upsert_meta(html: str, attr: str, key: str, content: str) -> str:
    pattern = rf'<meta\s+{attr}="{re.escape(key)}"\s+content="[^"]*"\s*/?>'
    tag = f'<meta {attr}="{key}" content="{escape(content, quote=True)}">'
    if re.search(pattern, html):
        return re.sub(pattern, tag, html, count=1)
    return html.replace('</head>', f'    {tag}\n  </head>', 1)


def upsert_canonical(html: str, href: str) -> str:
    tag = f'<link rel="canonical" href="{escape(href, quote=True)}">'
    if re.search(r'<link\s+rel="canonical"\s+href="[^"]*"\s*/?>', html):
        return re.sub(r'<link\s+rel="canonical"\s+href="[^"]*"\s*/?>', tag, html, count=1)
    return html.replace('</head>', f'    {tag}\n  </head>', 1)


def upsert_json_ld(html: str, items: list[dict]) -> str:
    html = re.sub(r'\s*<script type="application/ld\+json">.*?</script>', '', html, flags=re.S)
    if not items:
        return html
    scripts = '\n'.join(
        f'    <script type="application/ld+json">{json.dumps(item, ensure_ascii=False)}</script>'
        for item in items
    )
    return html.replace('</head>', f'{scripts}\n  </head>', 1)


def render_index_html(path: str, query: dict[str, list[str]] | None = None, entry: dict | None = None) -> str:
    seo = page_seo(path, query, entry)
    html = load_index_html()
    html = replace_title(html, seo['title'])
    html = upsert_meta(html, 'name', 'description', seo['description'])
    html = upsert_meta(html, 'property', 'og:title', seo['title'])
    html = upsert_meta(html, 'property', 'og:description', seo['description'])
    html = upsert_meta(html, 'property', 'og:url', seo['canonical'])
    html = upsert_meta(html, 'property', 'og:type', seo['og_type'])
    html = upsert_meta(html, 'property', 'og:image', OG_IMAGE)
    html = upsert_meta(html, 'name', 'twitter:card', 'summary_large_image')
    html = upsert_meta(html, 'name', 'twitter:title', seo['title'])
    html = upsert_meta(html, 'name', 'twitter:description', seo['description'])
    html = upsert_meta(html, 'name', 'twitter:image', OG_IMAGE)
    html = upsert_canonical(html, seo['canonical'])
    if seo['robots']:
        html = upsert_meta(html, 'name', 'robots', seo['robots'])
    html = upsert_json_ld(html, seo['json_ld'])
    return html


def robots_txt() -> str:
    return '\n'.join([
        'User-agent: *',
        'Disallow: /admin',
        'Disallow: /admin/',
        'Disallow: /api/',
        'Disallow: /blog/*/preview',
        'Allow: /',
        f'Sitemap: {SITE_ORIGIN}/sitemap.xml',
        '',
    ])


def sitemap_xml(entries: list[dict]) -> str:
    urls = []
    for path in STATIC_SITEMAP_PATHS:
        loc = SITE_ORIGIN if path == '/' else f'{SITE_ORIGIN}{path}'
        urls.append(f'  <url><loc>{escape(loc)}</loc></url>')
    for entry in entries:
        loc = f'{SITE_ORIGIN}/blog/{entry["id"]}'
        lastmod = ''
        date_value = entry.get('updated_at') or entry.get('date')
        if date_value:
            lastmod = f'<lastmod>{escape(str(date_value)[:10])}</lastmod>'
        urls.append(f'  <url><loc>{escape(loc)}</loc>{lastmod}</url>')
    body = '\n'.join(urls)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f'{body}\n'
        '</urlset>\n'
    )


def index_html_available() -> bool:
    return INDEX_HTML_PATH.is_file() and os.access(INDEX_HTML_PATH, os.R_OK)
