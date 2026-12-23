# Searchable guides

`npm run build:site` emits curated English and Simplified Chinese guides under `/guides/` and `/zh-cn/guides/`, with real HTML files, self-canonical URLs, reciprocal `hreflang`, `robots.txt`, and a sitemap. The pages link to the existing interactive hash routes; the standalone offline build remains separate. These files do not imply that a search engine has indexed the site.

The list in `scripts/seo-pages.mjs` is intentionally curated. When adding a guide, verify its public component or case is available; write useful, equivalent content in both languages; add its source and demo paths; and update the build tests. Keep the sitemap limited to generated, reviewed pages. Do not automatically generate thin pages for every catalog item. Review path changes and redirects before removing a published URL. The current nine guides cover six shipped cases; future case routes require their own reviewed content.

The static pages use ordinary language links and do not depend on the application locale provider. When integrating the site-wide localization work, connect the homepage entry to its shared locale resources and preserve these stable URLs, self-canonical links and reciprocal alternates. Do not publish navigation-only translations or alternates for missing pages.

Run `npm run build:site && node --test tests/seo.test.mjs`. Serve `site-dist` over HTTP to check direct loading, refresh, missing paths and interaction links. Static host behavior and indexing must also be checked after deployment.
