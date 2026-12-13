# Frontend resources

The initial repository contained no design files. The attached engineering brief specifies the frontend foundation. The owner will supply visual references separately.

As resources arrive, record their path, approved use, owner or source, and any implementation constraints. The Phase 0 web page displays the product name and API status. Brand, typography, design tokens, components and product layouts await those resources.

## Owner-provided development references

These resources guide frontend implementation and review. Mailonym's visual direction and component inventory will come from its own approved design resources.

| Resource | Use in Mailonym |
| --- | --- |
| [Unslop](https://github.com/heydamir/unslop/tree/896748a3220f50b16070b065941d9abba9e9b4f3/skills/unslop) | Guide visual polish. Review hierarchy, spacing, typography, copy and interaction details against Mailonym's design direction. |
| [Unslop Anything](https://github.com/erkamyaman/unslop-anything/tree/71b4bbdb658120789fca725e68675f0f137b3aab/skills/unslop-anything) | Review running screens and key flows. Check keyboard and focus behavior, responsive layout, reduced motion, loading, empty and error states, and whether existing controls still work after polish. |
| [shadcn/ui](https://ui.shadcn.com) | Use as the component foundation once the design inventory calls for product components. |
| [Motion](https://motion.dev/docs/react-installation) | Use as the sole animation library when approved interactions need it. Respect reduced-motion preferences. |

## Required frontend workflow

Run `pnpm setup:ui-review` once per checkout to install both pinned guides under `.agents/skills/` for Codex. The repository-local copies carry their upstream licenses. Setup uses Git, Node.js and access to GitHub. The script preserves an existing installation and stops on a revision mismatch.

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
