import { details } from './seo-details.mjs'
import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

// Curated pages: add a reviewed entry when a component or case has useful guidance.
// URLs are real static files; interactive demos remain on the existing hash router.
const origin = 'https://limoui.com'
const pages = [
  {path:'guides/ai-chat',title:'AI Chat React component',description:'Build a conversation interface with Limo UI AIChat, attachments and a local streaming example.',demo:'components/AIChat',source:'site/examples/AIChat.tsx',intro:'AIChat combines a conversation log with a composer. Your application owns the messages and the response; the component does not connect to a model.',steps:['Open the interactive example and load the sample conversation.','Scroll up, then select Stream sample reply. New output is indicated without interrupting your reading position.','Select Jump to latest to return to the live tail. The sample stream is local.'],code:'import { AIChat } from "@limo-ui/react"\nimport "@limo-ui/react/styles.css"\n\n<AIChat messages={messages} onSend={send} />'},
  {path:'guides/ai-task',title:'AI Task React component',description:'Show task steps and pause or resume a local example with Limo UI AITask.',demo:'components/AITask',source:'site/examples/AITask.tsx',intro:'AITask displays named steps with status and optional details. The host application supplies progress and implements pause, resume and retry.',steps:['Open the task example and expand a step to read its details.','Choose Pause task, then Resume task to start the local timed demonstration.','Use Restart after all steps complete. The example uses local state, not a backend task protocol.'],code:'import { AITask } from "@limo-ui/react"\nimport "@limo-ui/react/styles.css"\n\n<AITask title="Research" steps={steps} onPause={pause} onResume={resume} />'},
  {path:'guides/installation',title:'Install Limo UI for React',description:'Build and install the Limo UI React preview from a local package.',demo:'docs/installation',source:'docs/README.md',intro:'Limo UI is a React component library in design preview. Build a local package before installing it in a React 18.2 or 19 application.',steps:['Use Node.js 24 and npm. Clone the repository, install dependencies and build the package.','Install the resulting tarball in your React application. Import the stylesheet once.','The preview is installed from a local tarball; it is not presented as a published registry release.'],code:'git clone https://github.com/jonathan-products/limo-ui.git\ncd limo-ui\nnpm ci\nnpm run build\nnpm pack\n# In your app: npm install /path/to/limo-ui-react-0.1.0.tgz'},
  ...[
    ['linear','Linear-inspired issue tracking UI in React','Filter and sort fictional issues, assign owners and add comments.','Open Relay and select an issue. Use the command menu or select multiple rows to assign them.','LinearCase'],
    ['stack-ai','Stack AI-inspired workflow editor in React','Connect inputs to an AI step, test a timeout and inspect a local run trace.','Enable Fail next attempt, choose Test step and Retry. Run workflow starts a separate full run.','StackAICase'],
    ['chatgpt','ChatGPT-inspired palette conversation in React','Explore a local conversation that generates color palettes and exports CSS or JSON.','Ask for a palette, stop or regenerate a reply, then inspect and copy the result.','ChatGPTCase'],
    ['perplexity','Perplexity-inspired research interface in React','Review a simulated research report and inspect its fictional sources.','Compare the example tools and open citations to examine the source records.','PerplexityCase'],
    ['v0','v0-inspired dashboard builder interface in React','Edit a fictional dashboard through a local prompt and restore a version.','Describe a dashboard, adjust its design and compare or restore versions.','V0Case'],
    ['codex','Codex-inspired code review interface in React','Review a simulated patch, attach comments and approve or reject changes.','Open a task, inspect the proposed diff and choose a review decision.','CodexCase'],
    ['multica','Multica-inspired agent team workspace in React','Assign fictional work to agents and inspect retries and review decisions.','Assign TD-214 to Mica, pause the running task, then connect lab-03 and inspect attempts in Run log.','MulticaCase'],
    ['orca','Orca-inspired parallel worktree UI in React','Compare simulated worktrees, checks and review without running Git or shell commands.','Create a task with a simulated failure, retry the check and inspect Trace. The earlier failure remains in the timeline.','OrcaCase'],
    ['langfuse','Langfuse-inspired agent observability UI in React','Investigate a fictional slow trace and compare simulated costs and evaluations.','Open tr_8e4c, choose Inspect error, then compare it with tr_71bf and evaluate the run.','LangfuseCase'],
  ].map(([id,title,description,step,component])=>({path:'guides/cases/'+id,title,description,demo:'cases/'+id,source:'site/cases/'+id+'/README.md',intro:description+' This independently designed example uses fictional data and runs locally, without a model, account or API key.',steps:[step,'Open Source in the workspace to inspect the example and the Limo UI components it uses.','Changes are held in memory; reloading resets the simulation.'],code:`// Site example, not a package export. From site/cases/:\nimport { ${component} } from "./${id}"`}))
]
const registry = await readFile('site/cases/registry.ts', 'utf8')
const catalog = await readFile('site/catalog.ts', 'utf8')
const projects = await readFile('site/cases/projects.ts', 'utf8')
const roadmapIds = new Set((await Promise.all((await readdir('site/roadmap-catalog')).filter(f => f.endsWith('.json')).map(async f => JSON.parse(await readFile('site/roadmap-catalog/' + f, 'utf8'))))).flat().map(entry => entry[0]))
for (const p of pages) {
 if (p.demo.startsWith('cases/')) {
  const id = p.demo.slice('cases/'.length)
  if (!projects.includes(`id: "${id}"`) || !registry.includes(`import("./${id}/`))
   throw new Error(`Case is not registered with an implementation: ${id}`)
 }
 if (p.demo.startsWith('components/') && !catalog.includes(`"${p.demo.slice('components/'.length)}"`))
  throw new Error(`Component not in catalog: ${p.demo}`)
}
if (new Set(pages.map(p => p.path)).size !== pages.length) throw new Error('Duplicate guide path')
for (const p of pages) {
 await readFile(p.source)
 const detail = details[p.path]
 if (!detail || detail.en.length !== 3 || detail.zh.length !== 3) throw new Error(`Missing editorial details: ${p.path}`)
 for (const id of detail.components) {
  if (!catalog.includes(`"${id}"`) && !roadmapIds.has(id)) throw new Error(`Unknown related component: ${id}`)
  await readFile(`site/examples/${id}.tsx`)
 }
}
if (Object.keys(details).length !== pages.length) throw new Error('Unmatched editorial details')
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const translations = [
 ['AI Chat React 对话组件','使用 Limo UI AIChat 构建对话界面，体验本地示例的流式更新与阅读位置保护。','AIChat 将对话记录与输入框组合在一起。消息和回复由应用提供，组件本身不会连接模型。',['打开交互示例，选择“加载示例对话”。','向上阅读，再选择“流式生成示例回复”；新内容到达时，阅读位置保持不变。','选择“跳至最新消息”返回最新内容。示例更新在本地模拟。']],
 ['AI Task React 任务组件','使用 Limo UI AITask 展示任务步骤，并体验本地暂停与恢复。','AITask 展示步骤状态与可展开详情；进度、暂停、恢复和重试由宿主应用控制。',['打开任务示例，展开步骤查看详情。','选择“暂停任务”，再选择“继续任务”，启动本地计时示例。','全部完成后可选择“重新启动任务”。此计时器不代表后端任务协议。']],
 ['安装 Limo UI React 预览版','构建本地软件包并将 Limo UI React 组件用于应用。','Limo UI 目前处于设计预览阶段。请先构建本地软件包，再安装到 React 18.2 或 19 项目。',['使用 Node.js 24 和 npm，克隆仓库并安装依赖。','构建并打包，然后在应用中安装生成的 tarball，并导入一次样式表。','本示例使用本地包，不假设已发布到 npm。']],
 ['Linear 风格 React 问题跟踪界面','筛选虚构的问题、分配负责人并查看讨论。','Relay 是受 Linear 启发的独立示例。人员、项目和问题均为虚构，改动保存在内存中。',['打开问题，查看详情和活动记录。','筛选或排序列表，选择多项后批量分配，再使用撤销。','打开“源码”查看实现和使用的组件；重新加载会重置数据。']],
 ['Stack AI 风格 React 工作流编辑器','连接输入和 AI 步骤，测试超时并查看本地运行轨迹。','这是受 Stack AI 启发的工作流示例；执行结果由本地模拟器生成，无需模型或密钥。',['连接输入节点，选择 AI 步骤并开启“下次运行失败”。','选择“测试步骤”模拟超时，再用“重试”重试失败步骤。','查看“运行轨迹”，然后用“运行工作流”启动独立的完整运行。']],
 ['ChatGPT 风格 React 配色对话界面','通过本地对话生成配色，并复制 CSS 或 JSON。','Folio 是受 ChatGPT 启发的配色示例。回复与配色来自本地数据，不调用模型。',['输入配色需求并查看流式回复。','停止或重新生成回复，检查工具信息和配色预览。','复制 CSS 或 JSON；刷新页面会恢复示例会话。']],
 ['Perplexity 风格 React 研究界面','比较虚构工具并查看报告中的引用和来源。','Quarry 是受 Perplexity 启发的研究示例。价格、来源和结论均为虚构数据，本地模拟不检索网页。',['运行示例研究并比较工具。','打开引用，检查对应的虚构来源记录。','使用“源码”了解 ResearchProgress 和引用组件的实现。']],
 ['v0 风格 React 仪表盘构建界面','通过本地提示编辑虚构仪表盘并恢复版本。','Northstar 受 v0 和 Lovable 启发，使用本地规则更新虚构仪表盘，不执行任意代码或调用模型。',['发送示例提示创建仪表盘。','调整 design.json，比较预览和版本。','恢复先前版本；刷新页面会重置内存中的更改。']],
 ['Codex 风格 React 代码审查界面','审阅模拟补丁、添加评论并批准或拒绝修改。','Patchwork 受 GitHub 和 Codex 启发。文件、任务与检查均为内存中的模拟，不连接仓库或执行代码。',['打开任务并查看“变更”中的差异。','选择代码行添加评论，然后审阅并批准或拒绝补丁。','查看“运行历史”；重置任务可恢复原始内容。']],
 ['Multica 风格 React 智能体协作界面','分配虚构任务、检查重试并评审工作结果。','Tandem 受 Multica 启发，智能体和运行环境均为本地模拟，不访问仓库或执行外部任务。',['把 TD-214 分配给 Mica，暂停正在运行的任务。','连接 lab-03，在“智能体”和“运行记录”中比较尝试；TD-207 的重试保留先前失败。','检查 TD-208 的计划修订并评审。刷新页面会重置数据。']],
 ['Orca 风格 React 并行工作树界面','比较模拟工作树、检查和审查结果，不执行 Git 或 shell 命令。','Harbor 受 Orca 启发，所有工作树和代理均为虚构；不会访问网络服务或运行真实命令。',['比较自行车预览中的“原版”与“补丁”。','新建模拟失败任务，选择“重试检查”，再查看“轨迹”中的先前失败。','终端只接受 status、files、check 和 help；刷新会重置会话。']],
 ['Langfuse 风格 React 智能体观测界面','检查虚构慢速追踪、模拟成本与评测。','Lumen 受 Langfuse 启发，使用本地虚构数据；时间、token 用量和费用均为模拟。',['按延迟或成本排序，打开 tr_8e4c 并选择“定位错误”。','选择“最高成本”检查另一项模型费用，再与 tr_71bf 比较。','为运行记录评分并添加可选备注；评价只在当前访问期间保留。']],
]
if (translations.length !== pages.length) throw new Error('Missing translation')
const categories = [['Components',0,2],['Installation',2,3],['Product cases',3,12]]
const navigationMotion = await readFile(new URL('../src/motion/navigation.css', import.meta.url), 'utf8')
const css = navigationMotion + `:root{color-scheme:light dark;--bg:#f7f7f5;--ink:#202127;--muted:#606571;--panel:#fff;--line:#dfe1e5;--accent:#4b59a7}*{box-sizing:border-box}body{margin:0;overflow-x:clip;background:var(--bg);color:var(--ink);font:16px/1.7 system-ui,sans-serif}header,main,footer{width:min(100% - 40px,1080px);margin:auto}header{display:flex;justify-content:space-between;gap:1rem;align-items:center;padding:25px 0;border-bottom:1px solid var(--line)}header a:first-child{font-size:1.1rem;font-weight:750;letter-spacing:-.04em}a{color:var(--accent);text-underline-offset:3px}main{padding:48px 0 72px}h1{font-size:clamp(2rem,5vw,3.5rem);letter-spacing:-.045em;line-height:1.1;max-width:20ch}h2{margin-top:2.5rem;letter-spacing:-.025em}p,li{max-width:70ch}p{color:var(--muted)}.lead{font-size:1.15rem}.actions{display:flex;flex-wrap:wrap;gap:12px;margin:28px 0}.actions a{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 15px}.card{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:20px;margin:12px 0}.card h3{margin:0}.card p{margin:.3rem 0 0}pre{overflow:auto;background:var(--panel);border:1px solid var(--line);padding:18px;border-radius:12px}footer{border-top:1px solid var(--line);padding:24px 0 40px}@media(prefers-color-scheme:dark){:root{--bg:#17181c;--ink:#eeeef2;--muted:#b2b5c0;--panel:#222329;--line:#393b44;--accent:#b6c2ff}}`
const url=(p,zh)=>`${origin}/${zh?'zh-cn/':''}${p}/`
const alternates=p=>`<link rel="alternate" hreflang="en" href="${url(p,false)}"><link rel="alternate" hreflang="zh-CN" href="${url(p,true)}"><link rel="alternate" hreflang="x-default" href="${url(p,false)}">`
async function emit(path,zh,title,description,body) {
 const actual=(zh?'zh-cn/':'')+path
 const html=`<!doctype html><html lang="${zh?'zh-CN':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="/limo.svg"><title>${esc(title)} | Limo UI</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${url(path,zh)}">${alternates(path)}<style>${css}</style></head><body data-limo-enter="${path==='guides'?'pop':'push'}"><header><a href="${zh?'/?lang=zh-CN':'/'}">Limo UI</a><nav aria-label="Language"><a hreflang="${zh?'en':'zh-CN'}" href="/${zh?'':'zh-cn/'}${path}/">${zh?'English':'简体中文'}</a></nav></header>${body}<footer><a href="/${zh?'zh-cn/':''}guides/">${zh?'所有指南':'All guides'}</a> · <a href="${zh?'/?lang=zh-CN':'/'}">Limo UI</a></footer></body></html>`
 const dir=join('site-dist',actual); await mkdir(dir,{recursive:true}); await writeFile(join(dir,'index.html'),html)
}
for(const zh of [false,true]) {
 const index=categories.map(([label,start,end],i)=>`<section><h2>${zh?['组件','安装','产品案例'][i]:label}</h2>${pages.slice(start,end).map((p,j)=>{const tr=translations[start+j];return `<article class="card"><h3><a href="/${zh?'zh-cn/':''}${p.path}/">${esc(zh?tr[0]:p.title)}</a></h3><p>${esc(zh?tr[1]:p.description)}</p></article>`}).join('')}</section>`).join('')
 await emit('guides',zh,zh?'组件与案例指南':'Component and case guides',zh?'了解 Limo UI 组件、安装步骤及九个本地交互案例。':'Explore Limo UI components, installation and nine interactive local cases.',`<main><h1>${zh?'组件与案例指南':'Component and case guides'}</h1><p class="lead">${zh?'从组件用法到完整工作流，阅读指南并打开交互示例。案例使用虚构数据和本地模拟。':'From component APIs to complete workflows, read the guides and open interactive examples. Cases use fictional data and local simulation.'}</p>${index}</main>`)
 for(let i=0;i<pages.length;i++){
  const p=pages[i], tr=translations[i], title=zh?tr[0]:p.title, description=zh?tr[1]:p.description, intro=zh?tr[2]:p.intro, steps=zh?tr[3]:p.steps
  const boundary=p.path.startsWith('guides/cases/') ? (zh?'这是站点源码中的示意片段，案例视图不是 npm 包的公开导出。请查看完整源码。':'This is a site source excerpt; case views are not npm package exports. See the full source.') : (zh?'这是集成示意片段，应用需提供所引用的变量和回调。请查看完整示例。':'This integration excerpt uses variables and callbacks supplied by your application. See the full example.')
  const detail=details[p.path], paragraphs=zh?detail.zh:detail.en
  const related=detail.components.map(id=>`<li><a href="/${zh?'?lang=zh-CN':''}#/components/${id}">${esc(id)}</a></li>`).join('')
  const disclaimer=p.path.startsWith('guides/cases/') ? `<p>${zh?'独立创作的灵感案例，与所提产品无官方关联。':'An independently created, inspired-by example; it is not affiliated with the named product.'}</p>` : ''
  const body=`<main><a href="/${zh?'zh-cn/':''}guides/">← ${zh?'所有指南':'All guides'}</a><h1>${esc(title)}</h1><p class="lead">${esc(intro)}</p><div class="actions"><a href="/${zh?'?lang=zh-CN':''}#/${p.demo}">${zh?'打开交互示例':'Open interactive demo'}</a><a href="https://github.com/jonathan-products/limo-ui/blob/main/${p.source}">${zh?'查看完整源码':'View full source'}</a></div>${disclaimer}<h2>${zh?'应用场景':'What this solves'}</h2><p>${esc(paragraphs[0])}</p><h2>${zh?'动手体验':'Try it'}</h2><ol>${steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><p>${esc(paragraphs[2])}</p><h2>${zh?'相关组件与状态':'Components and state'}</h2><p>${esc(paragraphs[1])}</p><ul>${related}</ul><h2>${p.path==='guides/installation'?(zh?'构建软件包':'Build the package'):(zh?'集成示例':'Integration excerpt')}</h2>${p.path==='guides/installation'?'':`<p>${boundary}</p>`}<pre><code>${esc(p.code)}</code></pre><p>${zh?'API 在稳定版本发布前可能变化。':'APIs may change before a stable release.'}</p></main>`
  await emit(p.path,zh,title,description,body)
 }
}
await writeFile('site-dist/robots.txt',`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`)
const paths=['guides',...pages.map(p=>p.path)]
await writeFile('site-dist/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[false,true].flatMap(zh=>paths.map(p=>`<url><loc>${url(p,zh)}</loc></url>`)).join('')}</urlset>\n`)
console.log(`Generated ${paths.length * 2} reviewed guide pages`)
