# Searchable guides

`npm run build:site` emits reviewed English guides under `/guides/`, with actual HTML files, canonical URLs, `robots.txt`, and a sitemap. The guides link to the existing interactive hash routes; the standalone offline build remains a separate artifact. These files do not imply that a search engine has crawled or indexed the site.

The list in `scripts/seo-pages.mjs` is intentionally curated. When adding a guide, first verify the public component or case is available, write a unique description and actionable example, add its source and demo paths, and extend `tests/seo.test.mjs`. Case walkthroughs are read from each case's reviewed README during the build. Keep the sitemap limited to published pages. Do not automatically generate a thin page for every catalog item. Review path changes and redirects before removing a published URL.

English is the only generated language. When full translated content is ready, integrate with the site's locale model and generate distinct `/zh-cn/` pages with translated content and self-canonical URLs. Add reciprocal `hreflang` links only between equivalent published translations, including self references. Do not generate placeholder translations or alternate links to missing pages.

Run `npm run build:site && node --test tests/seo.test.mjs`. Serve `site-dist` over HTTP to check direct loading, refresh, missing paths and interaction links. Static host behavior and indexing must also be checked after deployment.
