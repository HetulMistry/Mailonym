# Frontend architecture

React and TypeScript live in the `@mailonym/web` workspace and build with Vite. Tailwind is wired in for later design tokens. Browser routing owns page selection. The API client uses relative URLs and cancels its health check on unmount. The nearest application error boundary renders a plain error message.

Configure aliases and shadcn/ui components when approved design resources specify a component inventory. Introduce TanStack Query for shared fetching when business data is implemented. Only the web app is an active workspace package. Planned packages are contracts, API client, TypeScript config, shared config and optional clients.

Use Motion when approved interactions require an animation library. Follow the [required frontend workflow](FRONTEND_RESOURCES.md#required-frontend-workflow) before completing user-facing web changes.
