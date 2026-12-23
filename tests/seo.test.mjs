import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
test('bilingual static guides expose real, reciprocal pages', async () => {
 const xml=await readFile('site-dist/sitemap.xml','utf8')
 const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
 assert.equal(urls.length,26); assert.equal(new Set(urls).size,26); for (const id of ['multica','orca','langfuse']) { assert.ok(urls.includes(`https://limoui.com/guides/cases/${id}/`)); assert.ok(urls.includes(`https://limoui.com/zh-cn/guides/cases/${id}/`)) }
 const robots=await readFile('site-dist/robots.txt','utf8'); assert.match(robots,/Sitemap: https:\/\/limoui\.com\/sitemap\.xml/)
 const proof=await readFile('site-dist/google1b11c698b36f2707.html'); assert.equal(proof.length,53); assert.equal(createHash('sha256').update(proof).digest('hex'),'70977a498fe52819eee0934119beccaed5e0f71acf2bd9bd9cfd0a029cd7398f'); assert.ok(!xml.includes('google1b11c698b36f2707.html'))
 const titles=new Set()
 for(const url of urls) {
  const path=new URL(url).pathname, zh=path.startsWith('/zh-cn/'), enPath=zh?path.replace('/zh-cn/','/'):path
  const en='https://limoui.com'+enPath, cn='https://limoui.com/zh-cn'+enPath
  assert.ok(urls.includes(en)&&urls.includes(cn))
  const html=await readFile(join('site-dist',path,'index.html'),'utf8')
  assert.ok(html.includes(`<link rel="canonical" href="${url}">`))
  for(const [lang,target] of [['en',en],['zh-CN',cn],['x-default',en]]) assert.ok(html.includes(`hreflang="${lang}" href="${target}"`))
  assert.ok(html.includes(`<html lang="${zh?'zh-CN':'en'}">`));assert.match(html,/<h1>[^<]+<\/h1>/)
  const title=html.match(/<title>([^<]+)<\/title>/)?.[1];assert.ok(title&&!titles.has(title));titles.add(title)
  assert.match(html,/<meta name="description" content="[^"]+">/)
  if(zh) { assert.match(html,/[\u4e00-\u9fff]{4}/); assert.match(html,/href="\/\?lang=zh-CN"/) }
  if(enPath!='/guides/') {
   assert.match(html,/<ol>.+<\/ol>/);assert.match(html,zh ? /href="\/\?lang=zh-CN#\/(components|cases|docs)\// : /href="\/#\/(components|cases|docs)\//)
   assert.ok(html.includes(zh ? '<h2>应用场景</h2>' : '<h2>What this solves</h2>'))
   assert.ok(html.includes(zh ? '<h2>相关组件与状态</h2>' : '<h2>Components and state</h2>'))
   assert.match(html,zh ? /href="\/\?lang=zh-CN#\/components\// : /href="\/#\/components\//)
   if(enPath.includes('/cases/')) assert.ok(html.includes(zh ? '与所提产品无官方关联' : 'not affiliated with the named product'))
   const source=html.match(/href="https:\/\/github\.com\/jonathan-products\/limo-ui\/blob\/main\/([^"]+)"/);assert.ok(source);assert.ok((await stat(source[1])).isFile())
  }
  for(const [,href] of html.matchAll(/href="(\/(?:zh-cn\/)?guides\/[^"]*)"/g)) assert.ok((await stat(join('site-dist',href,'index.html'))).isFile())
 }
 const home=await readFile('site-dist/index.html','utf8'); assert.match(home,/<link rel="canonical" href="https:\/\/limoui\.com\/"/);assert.match(home,/<noscript>.*<h1>/)
})
