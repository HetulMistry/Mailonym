import type { Mail } from "../sample-mail";
import init from "./inbox.wasm?init";

type Classify = (archived: boolean, sent: boolean, starred: boolean) => number;

// Keep the inbox usable if a browser or local policy blocks Wasm.
const classify: Classify = await init().then(
  ({ exports }) => exports.folders as Classify,
  () => (archived, sent, starred) =>
    (!archived && !sent ? 1 : 0) |
    (starred ? 2 : 0) |
    (sent ? 4 : 0) |
    (archived ? 8 : 0),
);

export function folders(item: Mail) {
  return classify(!!item.archived, !!item.sent, !!item.starred);
}
