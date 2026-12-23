import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'

test('published guide pages have canonical URLs, useful content and resolvable links', async () => {
  const xml = await readFile('site-dist/sitemap.xml', 'utf8')
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
  assert.equal(urls.length, 9)
  assert.equal(new Set(urls).size, urls.length)
  const titles = new Set()
  const robots = await readFile('site-dist/robots.txt', 'utf8')
  assert.match(robots, /Sitemap: https:\/\/limoui\.com\/sitemap\.xml/)
  const proof = await readFile('site-dist/google1b11c698b36f2707.html')
  assert.equal(proof.length, 53)
  assert.equal(createHash('sha256').update(proof).digest('hex'), '70977a498fe52819eee0934119beccaed5e0f71acf2bd9bd9cfd0a029cd7398f')
  assert.ok(!xml.includes('google1b11c698b36f2707.html'))
  for (const url of urls) {
    const path = new URL(url).pathname
    const html = await readFile(join('site-dist', path, 'index.html'), 'utf8')
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`))
    assert.match(html, /<title>[^<]+<\/title>/)
    const title = html.match(/<title>([^<]+)<\/title>/)[1]
    assert.ok(!titles.has(title)); titles.add(title)
    assert.match(html, /<meta name="description" content="[^"]+">/)
    assert.match(html, /<h1>[^<]+<\/h1>/)
    assert.match(html, /<ol>.+<\/ol>/)
    assert.match(html, /href="\/#\/(components|cases|docs)\//)
    if (path.includes('/cases/')) assert.match(html, /<h2>Workspace walkthrough<\/h2>/)
    const source = html.match(/href="https:\/\/github\.com\/jonathan-products\/limo-ui\/blob\/main\/([^"]+)"/)
    assert.ok(source)
    assert.ok((await stat(source[1])).isFile())
    for (const [, href] of html.matchAll(/href="(\/guides\/[^"]+)"/g)) {
      assert.ok((await stat(join('site-dist', href, 'index.html'))).isFile())
    }
  }
})
