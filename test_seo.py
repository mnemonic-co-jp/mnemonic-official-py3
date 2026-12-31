import unittest

from seo import (
    canonical_host_redirect,
    excerpt_text,
    legacy_redirect,
    page_seo,
    robots_txt,
    sitemap_xml,
)


class SeoHelpersTest(unittest.TestCase):
    def test_www_redirects_to_apex(self):
        self.assertEqual(
            canonical_host_redirect('www.mnemonic.co.jp', '/about', ''),
            'https://mnemonic.co.jp/about',
        )
        self.assertIsNone(canonical_host_redirect('mnemonic.co.jp', '/about', ''))

    def test_legacy_about_and_lp_redirects(self):
        self.assertEqual(legacy_redirect('/page/about'), '/about')
        self.assertEqual(legacy_redirect('/lp'), '/lp/')
        self.assertEqual(legacy_redirect('/about/'), '/about')
        self.assertIsNone(legacy_redirect('/about'))

    def test_page_seo_for_works_and_preview(self):
        works = page_seo('/works')
        self.assertIn('制作実績', works['title'])
        self.assertEqual(works['canonical'], 'https://mnemonic.co.jp/works')
        preview = page_seo('/blog/123/preview')
        self.assertEqual(preview['robots'], 'noindex, nofollow')

    def test_unknown_path_keeps_public_metadata_without_noindex(self):
        seo = page_seo('/this-page-does-not-exist')
        self.assertIn('ページが見つかりません', seo['title'])
        self.assertIsNone(seo['robots'])

    def test_excerpt_and_sitemap(self):
        self.assertTrue(excerpt_text('本文です。' * 40).endswith('…'))
        xml = sitemap_xml([{'id': 123, 'date': '2026-04-07T00:00:00+09:00'}])
        self.assertIn('https://mnemonic.co.jp/blog/123', xml)
        self.assertIn('https://mnemonic.co.jp/lp/', xml)
        self.assertIn('Sitemap: https://mnemonic.co.jp/sitemap.xml', robots_txt())


if __name__ == '__main__':
    unittest.main()
