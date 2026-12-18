import type { Entry } from "./catalog"

const repository = "https://github.com/jonathan-products/limo-ui"
const stylesheet = "@limo-ui/react/styles.css"

export const buildPackage = `git clone ${repository}.git
cd limo-ui
npm ci
npm pack`

export const setupPrompt = "Set up Limo UI using https://limoui.com/setup-prompt.md"

export function componentPrompt(item: Entry) {
  return `Add the Limo UI ${item.title} component where it fits in this React project.

${item.description}
Relevant props include ${item.props}.

Use the "@limo-ui/react" imports in the working example at ${repository}/blob/main/site/examples/${item.id}.tsx.

Adapt its data, callbacks, and any demo assets to the app. Keep its accessible labels and interaction behavior. Use a client component if the app uses React Server Components. Make sure "${stylesheet}" is loaded once in the app. If the library is missing, follow the installation guide at https://limoui.com/#/docs/installation.

Run the project's relevant checks and summarize where you added the component.`
}
