import { useLocale } from "./i18n"
import { version } from "../package.json"
import { CodeBlock } from "./CodeBlock"
import { SetupPrompt } from "./PromptBlock"
import { buildPackage, setupPrompt } from "./prompts"

export default function Docs() {
  const { locale, t } = useLocale()
  return (
    <main className="page inner-page docs">
      <p className="page-kicker">{t("Documentation")}</p>
      <h1>{t("Prompt")}</h1>
      <SetupPrompt text={setupPrompt} />
      <h2 id="manual-installation">{t("Manual Installation")}</h2>
      <h3>{t("Install the package")}</h3>
      <p>{t("Use React 18.2 or 19. Build the preview package from source with Node.js 24 and npm.")}</p>
      <CodeBlock label={t("Terminal")} text={buildPackage} />
      <p>{t("Copy the generated archive into your app directory and install it there.")}</p>
      <CodeBlock label={t("Terminal")} text={`npm install ./limo-ui-react-${version}.tgz`} />
      <h3>{t("Render a component")}</h3>
      <p>
        {locale === "zh-CN"
          ? "在入口文件中导入一次样式表。在 React Server Components 框架中，使用客户端组件处理交互。"
          : "Import the stylesheet once in your entry point. Use a client component for interactions in React Server Components frameworks."}
      </p>
      <CodeBlock
        label="Example.tsx"
        text={
          '"use client"\n\nimport { Button, Dialog } from "@limo-ui/react"\nimport "@limo-ui/react/styles.css"\n\nexport default function Example() {\n  return (\n    <Dialog title="Welcome" trigger={<Button>Open dialog</Button>}>\n      Your first Limo UI component.\n    </Dialog>\n  )\n}'
        }
      />
      <h2 id="customize-theme">{t("Customize the theme")}</h2>
      <p>
        {locale === "zh-CN" ? (
          <>
            在 HTML 元素上设置 <code>data-limo-theme="dark"</code> 或 <code>data-limo-theme="light"</code>
            ，使浮动菜单和对话框继承主题。在 <a href="#/tokens">设计令牌</a> 中创建覆盖样式。
          </>
        ) : (
          <>
            Apply <code>data-limo-theme="dark"</code> or <code>data-limo-theme="light"</code> to the HTML
            element so floating menus and dialogs inherit your choices. Create overrides in{" "}
            <a href="#/tokens">Design tokens</a>.
          </>
        )}
      </p>
      <h2 id="interaction-motion" tabIndex={-1}>
        {t("Motion and Reduced Motion")}
      </h2>
      <p>
        {locale === "zh-CN" ? (
          <>
            在<a href="#/components/ProductTour">分步引导</a>里前进或返回，只有说明文字跟随方向移动。
            将步骤序号传给 <code>useLimoMotion</code>，把 ref 放在内容层上。输入、焦点和按钮都留在原位。
            系统开启减弱动效或主题速度为零时，内容直接更新。
          </>
        ) : (
          <>
            Try moving forward and back in <a href="#/components/ProductTour">Product Tour</a>. Pass the
            step number to <code>useLimoMotion</code> and place the ref on the explanation. Inputs, focus
            and controls stay put. Reduced motion or zero theme speed makes the update immediate.
          </>
        )}
      </p>
      <CodeBlock
        label="Step.tsx"
        text={`"use client"

import { useLimoMotion } from "@limo-ui/react"

export function Step({ index, text }: { index: number, text: string }) {
  const ref = useLimoMotion<HTMLParagraphElement>(index, { preset: "step" })
  return <p ref={ref}>{text}</p>
}`}
      />
      <p>
        {locale === "zh-CN" ? (
          <>
            试试<a href="#/components/NavigationStack">逐层导航</a>、
            <a href="#/components/Drawer">边缘抽屉</a>、<a href="#/components/Popover">锚点弹层</a>和
            <a href="#/components/SortableList">列表排序</a>。 在触屏上，还可以
            <a href="#/components/SwipeActions">侧滑显示操作</a>或
            <a href="#/components/PullToRefresh">下拉刷新</a>。两者都用 <code>useTouchGesture</code>{" "}
            识别手势。
          </>
        ) : (
          <>
            Try <a href="#/components/NavigationStack">drill-down navigation</a>, an{" "}
            <a href="#/components/Drawer">edge drawer</a>, an{" "}
            <a href="#/components/Popover">anchored popover</a> or a{" "}
            <a href="#/components/SortableList">sortable list</a>. On touch screens,{" "}
            <a href="#/components/SwipeActions">swipe for actions</a> or{" "}
            <a href="#/components/PullToRefresh">pull to refresh</a>. Both use <code>useTouchGesture</code>.
          </>
        )}
      </p>
      <h2 id="connect-application">{t("Connect your application")}</h2>
      <p>
        {locale === "zh-CN" ? (
          <>
            示例在本地运行。向 <a href="#/components/AIChat">AI Chat</a> 传入消息和 <code>onSend</code>{" "}
            处理函数。将服务商密钥保存在服务器中，在服务端校验附件并实现自己的取消逻辑。组件库不会发送模型请求。
          </>
        ) : (
          <>
            Examples run locally. Pass messages and an <code>onSend</code> handler to{" "}
            <a href="#/components/AIChat">AI Chat</a>. Keep provider keys on your server, validate
            attachments there and supply your own cancellation logic. The library makes no model requests.
          </>
        )}
      </p>
      <h2 id="credits">{t("Credits")}</h2>
      <p>
        {locale === "zh-CN" ? (
          <>
            基于 <a href="https://base-ui.com">Base UI</a> 与 <a href="https://daypicker.dev">DayPicker</a>
            ，使用 <a href="https://lucide.dev">Lucide</a> 图标和 Geist 字体。示例照片来自{" "}
            <a href="https://unsplash.com/license">Unsplash</a>，包括{" "}
            <a href="https://unsplash.com/photos/zAjdgNXsMeg">Luca Bravo 的湖景照片</a>。照片独立于 MIT
            许可的组件代码。
          </>
        ) : (
          <>
            Built on <a href="https://base-ui.com">Base UI</a> and{" "}
            <a href="https://daypicker.dev">DayPicker</a>, with <a href="https://lucide.dev">Lucide</a>{" "}
            icons and Geist type. Demo photographs are from{" "}
            <a href="https://unsplash.com/license">Unsplash</a>, including{" "}
            <a href="https://unsplash.com/photos/zAjdgNXsMeg">Luca Bravo’s lake</a>. Photos are separate
            from the MIT-licensed component code.
          </>
        )}
      </p>
    </main>
  )
}
