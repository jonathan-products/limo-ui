# Set up Limo UI

Set up `@limo-ui/react` in the current project and verify that it renders.

1. Inspect the project’s React version, package manager, and entry point. Limo UI supports React 18.2 and 19. If the package is already installed, use the existing version.
2. If the app needs the package, use Node.js 24 to build the preview tarball from the Limo UI repository. Run these commands in a temporary directory outside the project.

   ```sh
   git clone https://github.com/jonathan-products/limo-ui.git
   cd limo-ui
   npm ci
   npm pack
   ```

3. Copy the `.tgz` file printed by `npm pack` into the app and install it from an app-relative path using the project’s package manager. Keep the tarball at that path so clean installs can resolve it.
4. Import `@limo-ui/react/styles.css` once at the app’s global styling entry point. Render a `Button` from `@limo-ui/react` in an appropriate page to verify setup. Use a client component for interactive examples in an app with React Server Components.
5. Run the project’s type check or build. Report where the stylesheet is loaded, how to see the example, and the result of the check.
