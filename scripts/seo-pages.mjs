import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// Curated pages: add a reviewed entry when a component or case has useful guidance.
// URLs are real static files; interactive demos remain on the existing hash router.
const origin = 'https://limoui.com'
const pages = [
  {path:'guides/ai-chat',title:'AI Chat React component',description:'Build a conversation interface with Limo UI AIChat, attachments and a local streaming example.',demo:'components/AIChat',source:'site/examples/AIChat.tsx',intro:'AIChat combines a conversation log with a composer. Your application owns the messages and the response; the component does not connect to a model.',steps:['Open the interactive example and load the sample conversation.','Scroll up, then select Stream sample reply. New output is indicated without interrupting your reading position.','Select Jump to latest to return to the live tail. The sample stream is local.'],code:'import { AIChat } from "@limo-ui/react"\nimport "@limo-ui/react/styles.css"\n\n<AIChat messages={messages} onSend={send} />'},
  {path:'guides/ai-task',title:'AI Task React component',description:'Show task steps and pause or resume a local example with Limo UI AITask.',demo:'components/AITask',source:'site/examples/AITask.tsx',intro:'AITask displays named steps with status and optional details. The host application supplies progress and implements pause, resume and retry.',steps:['Open the task example and expand a step to read its details.','Choose Pause task, then Resume task to start the local timed demonstration.','Use Restart after all steps complete. The example uses local state, not a backend task protocol.'],code:'import { AITask } from "@limo-ui/react"\nimport "@limo-ui/react/styles.css"\n\n<AITask title="Research" steps={steps} onPause={pause} onResume={resume} />'},
  {path:'guides/installation',title:'Install Limo UI for React',description:'Build and install the Limo UI React preview from a local package.',demo:'docs/installation',source:'docs/README.md',intro:'Limo UI is a React component library in design preview. Build a local package before installing it in a React 18.2 or 19 application.',steps:['Use Node.js 24 and npm. Clone the repository, install dependencies and build the package.','Install the resulting tarball in your React application. Import the stylesheet once.','The preview is installed from a local tarball; it is not presented as a published registry release.'],code:'git clone https://github.com/jonathan-products/limo-ui.git\ncd limo-ui\nnpm ci\nnpm run build\nnpm pack\n# In your app: npm install /path/to/limo-ui-react-0.1.0.tgz'},
  ...[
    ['linear','Relay: issue tracking workspace','Filter and sort fictional issues, assign owners and add comments.','Open Relay and select an issue. Use the command menu or select multiple rows to assign them.','LinearCase'],
    ['stack-ai','Feedback digest: workflow editor','Connect inputs to an AI step, test a timeout and inspect a local run trace.','Enable Fail next attempt, choose Test step and Retry. Run workflow starts a separate full run.','StackAICase'],
    ['chatgpt','Folio: palette conversation','Explore a local conversation that generates color palettes and exports CSS or JSON.','Ask for a palette, stop or regenerate a reply, then inspect and copy the result.','ChatGPTCase'],
    ['perplexity','Quarry: research workspace','Review a simulated research report and inspect its fictional sources.','Compare the example tools and open citations to examine the source records.','PerplexityCase'],
    ['v0','Northstar: UI builder','Edit a fictional dashboard through a local prompt and restore a version.','Describe a dashboard, adjust its design and compare or restore versions.','V0Case'],
    ['codex','Patchwork: code review workspace','Review a simulated patch, attach comments and approve or reject changes.','Open a task, inspect the proposed diff and choose a review decision.','CodexCase'],
  ].map(([id,title,description,step,component])=>({path:'guides/cases/'+id,title,description,demo:'cases/'+id,source:'site/cases/'+id+'/README.md',intro:description+' This independently designed example uses fictional data and runs locally, without a model, account or API key.',steps:[step,'Open Source in the workspace to inspect the example and the Limo UI components it uses.','Changes are held in memory; reloading resets the simulation.'],code:`import { ${component} } from "./cases/${id}"`}))
]
const registry = await readFile('site/cases/registry.ts', 'utf8')
const catalog = await readFile('site/catalog.ts', 'utf8')
for (const p of pages) {
 if (p.demo.startsWith('cases/')) {
  const id = p.demo.slice('cases/'.length)
  if (!registry.includes(`id: "${id}"`) || !registry.includes(`import("./${id}/`))
   throw new Error(`Case is not registered with an implementation: ${id}`)
 }
 if (p.demo.startsWith('components/') && !catalog.includes(`"${p.demo.slice('components/'.length)}"`))
  throw new Error(`Component not in catalog: ${p.demo}`)
}
if (new Set(pages.map(p => p.path)).size !== pages.length) throw new Error('Duplicate guide path')
for (const p of pages) await readFile(p.source)
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const links=pages.map(p=>`<li><a href="/${p.path}/">${esc(p.title)}</a></li>`).join('')
for(const p of pages){
 let walkthrough = ''
 if (p.path.startsWith('guides/cases/')) {
  const guide = await readFile(p.source, 'utf8')
  const section = guide.match(/^## (?:Try[^\n]*|Walkthrough)\n([\s\S]*?)(?=^## |$(?![\s\S]))/m)
  if (!section) throw new Error(`Missing walkthrough in ${p.source}`)
  const lines = section[1].replace(/```[\s\S]*?```/g, '').split('\n')
   .map(line => line.trim().replace(/!?\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*|`/g, ''))
   .filter(Boolean)
  walkthrough = `<section><h2>Workspace walkthrough</h2>${lines.map(line => `<p>${esc(line)}</p>`).join('')}</section>`
 }
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(p.title)} | Limo UI</title><meta name="description" content="${esc(p.description)}"><link rel="canonical" href="${origin}/${p.path}/"><style>body{font:16px/1.65 system-ui,sans-serif;max-width:76rem;margin:auto;padding:2rem;color:#252a31}a{color:#355db1}nav ul{display:flex;flex-wrap:wrap;gap:.5rem 1.5rem;padding-left:1.3rem}main{max-width:54rem}pre{overflow:auto;background:#f1f3f5;padding:1rem;border-radius:.5rem}h1{line-height:1.15}li{margin:.3rem 0}@media(prefers-color-scheme:dark){body{background:#17191d;color:#ecedf0}a{color:#a6bcff}pre{background:#292c32}}</style></head><body><header><a href="/">Limo UI</a> / Guides</header><main><h1>${esc(p.title)}</h1><p>${esc(p.intro)}</p><p><a href="/#/${p.demo}">Open the interactive demo</a> · <a href="https://github.com/jonathan-products/limo-ui/blob/main/${p.source}">Read the source guide</a></p><h2>Try it</h2><ol>${p.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>${walkthrough}<h2>${p.path==='guides/installation'?'Build the package':'Use in your project'}</h2><pre><code>${esc(p.code)}</code></pre><p>For component APIs and current examples, inspect the linked source and interactive demo. APIs may change before a stable release.</p></main><nav aria-label="Guides"><h2>Explore more guides</h2><ul>${links}</ul></nav></body></html>`
 const dir=join('site-dist',p.path); await mkdir(dir,{recursive:true}); await writeFile(join(dir,'index.html'),html)
}
await writeFile('site-dist/robots.txt',`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`)
await writeFile('site-dist/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(p=>`<url><loc>${origin}/${p.path}/</loc></url>`).join('')}</urlset>\n`)
console.log(`Generated ${pages.length} reviewed guide pages`)
