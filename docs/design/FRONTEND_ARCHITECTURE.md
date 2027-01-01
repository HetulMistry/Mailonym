# Frontend architecture

## Planned WebAssembly client

[ADR-023](../decisions/ADR-023.md) proposes Rust compiled to WebAssembly for mailbox state, search expressions and draft editing. The existing React shell will render accessible controls with shadcn/ui and use Motion for animation. Keep provider credentials, mail transport and authorization on the server. Show the active account and sender when composing, and protect unsaved drafts during account changes or a client restart.

## Current web workspace

React and TypeScript live in the `@mailonym/web` workspace and build with Vite. Tailwind is wired in for later design tokens. Browser routing owns page selection. The API client uses relative URLs and cancels its health check on unmount. The nearest application error boundary renders a plain error message.

`/login` offers configured email magic links and optional Google sign-in. `/verify` asks for an explicit click to consume a link, avoiding automatic link consumption by mail scanners. `/app` checks the server session; a Vite development build can also show sample content using a session-scoped preview flag. The preview flag is not authorization. Workspace membership and private data authorization remain Phase 2 work.

Configure aliases and shadcn/ui components when approved design resources specify a component inventory. Introduce TanStack Query for shared fetching when business data is implemented. Only the web app is an active workspace package. Planned packages are contracts, API client, TypeScript config, shared config and optional clients.

Use Motion when approved interactions require an animation library. Follow the [required frontend workflow](FRONTEND_RESOURCES.md#required-frontend-workflow) before completing user-facing web changes.
