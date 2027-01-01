# Frontend resources

The owner delegated visual direction for the public landing page. Record the source, intended use and constraints when adding resources for other screens.

## Login and development workspace

| Resource | Use and constraints |
| --- | --- |
| Existing Mailonym landing page palette and typography (`web/src/styles.css`) | Visual reference for login and workspace preview. Continue warm paper, cobalt and restrained serif display type. |
| Existing shadcn button (`web/src/components/ui/button.tsx`) and local icons | Shared actions and navigation. Workspace content is sample content, not an account session. |

The skip action appears only in Vite development builds. It grants access to sample UI in the browser session and is not server authentication. Email sign-in uses a single-use magic link and The Google button uses the optional Clerk flow when configured, with pending/error states and an accessible callback status page. The existing Mailonym palette and shadcn button remain its visual reference. The workspace still contains sample mail after authentication.

### Main app direction

The owner wants the main app to feel like [Notion](https://www.notion.com) or [Arc](https://arc.net). Use them as references for calm chrome, a sidebar that holds navigation and accounts, content that fills the window, and fast keyboard use. Do not copy their layouts or assets. Mailonym keeps its own paper, cobalt and type.

In the app, use quiet buttons, tags and keys for most controls. The owner found the first version plain and static, so its post office details now carry hierarchy and state:

- Each account has an ink (cobalt, fern or madder in `sample-mail.ts`, with light and dark values in `workspace.css`). Its stamps use that ink, and opening the account re-inks the whole app.
- Mail that was new on arrival leads the inbox as envelope cards. Other mail stays in quiet rows.
- A solid stamp is unread. A pale, cancelled stamp is read. Screen readers hear "unread".
- The engraving covers the top of lists and the alias page in the current ink. `workspace/engraving.webp` is `mailbox.webp` with its darkness saved as transparency.
- Archived and sent letters fly to their place in the sidebar, and opening a letter strikes its postmark. Reduced motion skips both.

The workspace at `/app` (`web/src/workspace/`) follows this direction with sample mail from `web/src/sample-mail.ts`:

- A tinted frame holds a sidebar that hides with Ctrl \. On phones the sidebar is a drawer.
- The list and the open message sit side by side as sheets. Below 1100px the message covers the list.
- The address holds the view, account and message, so Back and reload keep your place.
- Ctrl K searches mail and runs commands. J, K, E, S, C, Z and / work outside text fields.
- Unsent messages and replies survive closing their window, but not a reload.
- Everything stays in memory and is labelled as sample mail. Nothing is sent or saved.

## Landing page

Theme switching retains the paper and engraving reference. Dark mode uses charcoal paper and an inverted monochrome engraving with screen blending to remove its pale image background. A compact SVG sun/moon control sits with the header actions. Manual changes reveal the new theme along an envelope-shaped fold; reduced motion and unsupported browsers switch immediately. Device preference is the default, with manual choices saved locally. The portfolio reference at https://hetulmistry.tech was attempted during review but rendered blank, so its transition was not copied.

| Resource | Use and constraints |
| --- | --- |
| [Engraving example in the pinned design guide](https://github.com/heydamir/unslop/blob/896748a3220f50b16070b065941d9abba9e9b4f3/skills/unslop/references/refs.md) | Single visual reference for the landing page. Use a cobalt engraving on warm paper and serif display type. |
| `web/public/mailonym.svg`, `web/public/icon.svg` and `web/src/mailbox.webp` | Original Mailonym mark, its favicon tile and the generated mailbox illustration. The mark is an @ whose letter is an envelope, for mail at any domain or alias. The owner approved it, so do not redraw it. Do not put an M in the ring, which resembles CoinMarketCap. It is cobalt on light and white on dark. Bundle all three locally. The illustration is decorative. |
| `web/src/styles.css` and `web/src/dm-sans.woff2` | Local Times serif stack for headings and a Latin subset of [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) for body and controls. Keep the SIL OFL notice. |
| `web/src/components/ui/` and `web/src/controls.css` | Shared controls, adapted from [shadcn/ui](https://github.com/shadcn-ui/ui). Keep the MIT notice. See [Controls](#controls). |
| `web/src/components/icon.tsx` | [Lucide](https://github.com/lucide-icons/lucide) line icons and the GitHub mark from [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0). Notices ship under `web/public/licenses`. |

The owner asked for the page to present the full email client with motion, interaction and easter eggs, and named the portfolio and [Stylenome](https://stylenome.site) as references. They guide the level of interaction. Mailonym's own post office world supplies the objects, so no layout, color or asset is copied.

| Section | Behavior and constraints |
| --- | --- |
| Hero | The headline enters once and its second line is inked. Envelopes loop, enter the opening and drop behind the engraved stack without fading. The flag, a second layer of the same illustration, kicks at each landing. Opening the mailbox throws a few letters out. The mailbox control pauses or resumes the loops. |
| Sample inbox (`inbox-demo.tsx`) | Account filter, search, star, archive, undo and J, K, E, S, Z and / shortcuts while focus is inside. Scrolling opens an envelope and lowers it, so the page pulls the inbox out. The inbox never moves, and focus inside it opens the envelope at once. Without scroll timelines the envelope is already open. |
| Domains (`domain-demo.tsx`) | A typed domain is written on an envelope, postmarked and used in example DNS records. Nothing is looked up, sent or saved. |
| Aliases (`alias-demo.tsx`) | Three switches, routes and a collapsible preview with an empty state. |
| Trackers (`tracker-loupe.tsx`) | A magnifying glass follows the pointer over a sample newsletter and shows a hidden pixel, a tagged link and a remote logo. Three tags move it for keyboard and touch. Marked as planned. |
| Price list (`rate-card.tsx`) | Every feature at $0 with its status. Keep the statuses in step with the roadmap. |
| Post pile (`post-pile.tsx`) | Letters and stamps fall, stack and can be thrown, using [matter-js](https://github.com/liabru/matter-js) (MIT) for physics. The owner approved adding libraries for this page on 2027-01-01. Motion remains the only animation library. It loads when the section is reached and stops once the letters rest. The pile is decorative and hidden from assistive technology. Reduced motion shows it already settled. |
| Footer wordmark (`wordmark.tsx`) | The dot of the i walks the word once when first seen, then hops to the letter under the pointer. A press ripples the letters. Decorative and hidden from assistive technology. |
| Stamps (`stamps.tsx`) | Six easter eggs, kept in `localStorage` under `mailonym-stamps`. The album lists a hint for each. Stamps never gate content. |

Use sample content and `.example` addresses. The demos make no delivery requests. State plainly that the product is in development, and do not add customer counts, testimonials or comparisons without a source. Reduced motion leaves every control and result in place without travel, and the page remains usable if storage is blocked. The footer shows the API version when available. Connection errors appear in development builds only.

## Type

The owner limits the product to two typefaces: the Times stack for the Mailonym name, headings and addresses, and DM Sans for everything else, code included. The name uses the same lettering as the footer wordmark wherever it appears. Do not use italics. A phrase that needs emphasis in a main heading uses `Engraved` (`engraved.tsx`): hatched letters that are inked on arrival, with the ink lifting under a mouse. Use it once per page.

## Controls

The owner asked for controls with the brand's character: tactile, flat and light. They are drawn in CSS as post office paper and add no dependency. `web/public/cancel.svg` is the one asset.

| Control | Look and use |
| --- | --- |
| Primary button | A perforated stamp, one per view. Engraved hatching inks in on hover. |
| Outline button | An envelope. Its airmail edge appears on hover and focus. |
| Quiet button | A tool inside a panel. Postmark rings appear on hover. |
| Field | An address line that inks on focus. A valid address is postmarked. Errors use a dashed line with a message. |
| Dropdown | Owner-approved [react-select](https://react-select.com/) in unstyled mode. Use the shared searchable field for senders and alias domains. |
| Switch | A letter slides across the track. |
| Tag, badge, key, disclosure | A punched parcel tag, a status label with more ink for finished work, a typewriter key and an envelope flap. |

Pressing a button leaves a cancellation mark that fades, and the same mark moves while a button is busy. Set `aria-busy` for that state. Disabled controls use a dashed outline. Reduced motion keeps every state and removes the movement.

Development builds show every control at `/components`. Production builds leave the page out. Add a control there when you add or change one.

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
