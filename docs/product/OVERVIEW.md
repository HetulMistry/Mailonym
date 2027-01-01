# Product overview

Mailonym is a free, self-hosted email client and identity platform in development. From the first complete release, users will be able to manage mail on their own domains and connect existing email accounts in the same inbox.

## What users will be able to do

- **Host mail on multiple domains.** Verify DNS ownership, create mailboxes and aliases, enable catch-all per domain and send from authorized addresses.
- **Connect existing accounts.** Keep mail with the current provider, sync messages and folders over IMAP and send through the account's authorized SMTP route. Make local storage and disconnection choices clear before connecting.
- **Manage daily mail.** Read conversations, search across accounts, organize messages, filter spam, save drafts, manage contacts, send attachments and reply from the right identity.
- **Protect identities.** Use disposable addresses, verified forwarding, masked replies, tracker controls and reserved retired addresses. Keep developer APIs and authorized testing on the roadmap.

## Free by design

Every feature is available in the self-hosted distribution without a subscription, license key, paid domain limit, mandatory SaaS or external telemetry. Operators may enforce resource and abuse limits. Domain registration, infrastructure and any third-party account charges remain the operator's or user's responsibility.

## First release scenario

On one self-hosted instance, verify two domains and connect an existing account. Receive mail from all three sources, search the unified inbox, move a connected message and confirm the change at its provider. Save and reopen a draft, send an attachment, then reply from each source with the correct sender and Sent copy. Retire an alias, disconnect the external account and confirm that neither can be used to send again. Repeat access checks from an unrelated workspace.

See the [roadmap](../../ROADMAP.md) for progress and the [system design](../architecture/SYSTEM_DESIGN.md) for the Rust and WebAssembly plan.
