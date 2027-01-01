# Frontend resources

The owner delegated visual direction for the public landing page. Record the source, intended use and constraints when adding resources for other screens.

## Login and development workspace

| Resource | Use and constraints |
| --- | --- |
| Existing Mailonym landing page palette and typography (`web/src/styles.css`) | Visual reference for login and workspace preview. Continue warm paper, cobalt and restrained serif display type. |
| Existing shadcn button (`web/src/components/ui/button.tsx`) and local icons | Shared actions and navigation. Workspace content is sample content, not an account session. |

The skip action appears only in Vite development builds. It grants access to sample UI in the browser session and is not server authentication. Email sign-in uses a single-use magic link and The Google button uses the optional Clerk flow when configured, with pending/error states and an accessible callback status page. The existing Mailonym palette and shadcn button remain its visual reference. The workspace still contains sample content after authentication.

## Landing page

Theme switching retains the paper and engraving reference. Dark mode uses charcoal paper and an inverted monochrome engraving with screen blending to remove its pale image background. A compact SVG sun/moon control sits with the header actions. Manual changes reveal the new theme along an envelope-shaped fold; reduced motion and unsupported browsers switch immediately. Device preference is the default, with manual choices saved locally. The portfolio reference at https://hetulmistry.tech was attempted during review but rendered blank, so its transition was not copied.

| Resource | Use and constraints |
| --- | --- |
| [Engraving example in the pinned design guide](https://github.com/heydamir/unslop/blob/896748a3220f50b16070b065941d9abba9e9b4f3/skills/unslop/references/refs.md) | Single visual reference for the landing page. Use a cobalt engraving on warm paper and serif display type. |
| `web/public/mailonym.svg` and `web/src/mailbox.webp` | Original envelope mark and generated mailbox illustration for Mailonym. Bundle both locally. The illustration is decorative. |
| `web/src/styles.css` and `web/src/dm-sans.woff2` | Local Times serif stack for headings and a Latin subset of [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) for body and controls. Keep the SIL OFL notice. |
| `web/src/components/ui/button.tsx` | [shadcn/ui New York button](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/button.tsx) adapted for native buttons and anchor styles. Keep the MIT notice. |
| `web/src/components/icon.tsx` | [Lucide](https://github.com/lucide-icons/lucide) line icons and the GitHub mark from [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0). Notices ship under `web/public/licenses`. |

Use sample addresses only for the interactive demo. The diagram illustrates planned forwarding, makes no delivery requests and stores nothing. Check the version endpoint in the footer independently.

The hero enters once, with the mailbox appearing when its image loads. In `web/src/components/mailbox.tsx`, original SVG envelopes follow a loop into the existing engraving. Motion runs the flight and the enabled demo routes while visible. The mailbox control pauses or resumes both. Reduced motion restores the static engraving and leaves the routes and alias count readable. The collapsible inbox preview shows one sample message per enabled alias, including an empty state when all are off.

## Owner-provided development references

These resources guide frontend implementation and review.

| Resource | Use in Mailonym |
| --- | --- |
| [Unslop](https://github.com/heydamir/unslop/tree/896748a3220f50b16070b065941d9abba9e9b4f3/skills/unslop) | Guide visual polish. Review hierarchy, spacing, typography, copy and interaction details against Mailonym's design direction. |
| [Unslop Anything](https://github.com/erkamyaman/unslop-anything/tree/71b4bbdb658120789fca725e68675f0f137b3aab/skills/unslop-anything) | Review running screens and key flows. Check keyboard and focus behavior, responsive layout, reduced motion, loading, empty and error states, and whether existing controls still work after polish. |
| [shadcn/ui](https://ui.shadcn.com) | Use as the component foundation once the design inventory calls for product components. |
| [Motion](https://motion.dev/docs/react-installation) | Use as the sole animation library when approved interactions need it. Respect reduced-motion preferences. |

## Required frontend workflow

Run `bun run setup:ui-review` once per checkout to install both pinned guides under `.agents/skills/` for Codex. The repository-local copies carry their upstream licenses. Setup uses Git, Node.js and access to GitHub. The script preserves an existing installation and stops on a revision mismatch.

1. Use one owner-approved visual reference for each screen or flow. Check the intended behavior before editing an existing flow.
2. Apply Unslop for visual polish. Use Mailonym's approved design resources for tokens, typography, layout and component choices.
3. Apply Unslop Anything for the final interface review. Run the detector against the touched frontend code, verify its findings in context, and exercise the changed flow in a browser with fixture data. Check applicable keyboard, focus, responsive, reduced-motion and state behavior.
4. Report what was verified and any checks that were blocked. If setup is blocked, use the pinned guides linked above and report any unavailable detector or browser checks.

Changing the component foundation, animation library, either review tool or its pinned revision, or this workflow requires explicit owner approval.

## Reference shortlist

Choose one reference source per screen or flow. Use the shortlist to find relevant examples and check the license of any component considered for reuse.

- **Components and themes** — [Skiper UI](https://skiper-ui.com/), [Aceternity UI](https://ui.aceternity.com/), [Magic UI](https://magicui.design/), [21st.dev](https://21st.dev/community/components), [Origin UI NG](https://www.originui-ng.com/), [Kibo UI](https://www.kibo-ui.com/), [tweakcn](https://tweakcn.com/), [Obsidian UI](https://temp.obsidianui.dev/), [Libraries.dev](https://libraries.dev/), [Animate UI](https://animate-ui.com/), [React Bits](https://reactbits.dev/), [Motion Primitives](https://lnkd.in/dU7JqNW8), [Cult UI](https://cult-ui.com/) and [affectUI](https://affectui.com/).
- **Animation references** - [React Spring](https://www.react-spring.dev/) and [Lottie React](https://lottiereact.com/) for interaction and animation examples.
- **Design and review references** — [ThinkUI](https://thinkui.xyz/), [Uizze](https://uizze.com/), [Taste Skill](https://lnkd.in/dH8-iBKB), [Emil Design Engineering](https://lnkd.in/dwCFfJYN), [Vercel Web Design Guidelines](https://lnkd.in/dV_8NdUE), [Impeccable](https://impeccable.style/) and [Make Interfaces Feel Better](https://lnkd.in/dstKdHEk). Select one review method for a given pass. Use Unslop Anything for the main interface review and Unslop for visual polish.

Keep bundled components and assets compatible with the self-hosted build. Use fixture data for reviews that involve external services or tools.
