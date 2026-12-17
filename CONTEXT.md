# Context — Domain Language

This file is the glossary for the wedding website project. Terms here are canonical — use them exactly. Implementation details belong in code or ADRs, not here.

## Guests & Personalization

- **Guest** — A person invited to the wedding, represented as a `guest` document in Sanity with a unique non-guessable slug. Each guest has their own personalized URL (`/[slug]`).
- **Linked plus-one** — A guest whose `plusOneType = "linked"` has a partner who is *also* a separate `guest` document. The partner has their own slug and own page.
- **Open plus-one** — A guest whose `plusOneType = "open"` may bring an unnamed companion. The companion's name is collected as free text during RSVP and is *not* a separate `guest` document.
- **Guest contact** — A guest's email address and PH mobile number, stored as durable attributes on the `guest` document (alongside `firstName`, `slug`). Contact is a property of *the person*, not of any single RSVP — it persists across RSVP edits and is captured/pre-filled during the RSVP flow. It exists to support email RSVP confirmation and a future SMS blast. Distinct from the **RSVP**, which is fully replaced on each submission. Contact is captured only for the guest actually interacting with the flow — a submitter is never asked for a linked partner's contact; the partner supplies their own if/when they open their personalized link. Gaps (e.g. a linked partner who never visits) are backfilled manually in Studio.
- **Guest parking** — A guest's answer to the car plate question, stored as a durable `parking` object on the `guest` document with a tri-state `status` (`plate` with the plate string, `unsure`, or `none` for not driving); absent means never asked. Like contact, it is a property of *the person*, not of any single RSVP, and is Sanity-only (not mirrored to the Sheets audit log). Collected in the RSVP chat after plus-one resolution and, for deferred or answered-for guests, via the plate-only form on the RSVP summary card. See ADR-0008.

## RSVP

- **RSVP** — The guest's current commitment state, stored on the Sanity `guest` document. Comprises `{attending, plusOneAttending, plusOneName}`. There is exactly one current RSVP per guest at any time.
- **RSVP submission** — A single user action that produces a new RSVP. Each submission *fully replaces* the prior RSVP — there is no piecewise editing of individual fields. A guest who wants to change anything re-runs the full chat flow.
- **RSVP audit log** — The append-only record of every RSVP submission, stored in Google Sheets. Sheets is *not* authoritative for "is this guest coming"; Sanity is. Sheets exists for chronological history and CSV export.
- **RSVP override** — A change to a guest's RSVP made by hand in Sanity Studio by an administrator, e.g. when a guest answers by text after the deadline. It is not an **RSVP submission**: it is not appended to the **RSVP audit log**, sends no confirmation email, does not touch a linked partner, and ignores the RSVP cutoff. See ADR-0009.
- **Answer** *(informal)* — Synonym for **RSVP** in conversation. Prefer "RSVP" in code and docs.

## Source of Truth

When state could live in either Sanity or Sheets:

- **Sanity is authoritative** for the current state of a guest (including their RSVP).
- **Sheets is derived/historical** — every submission appends; nothing is updated in place.

## Wedding Details & Calendar

- **Wedding details** — The ceremony and reception logistics shown in the "When & Where" scroll chapter, stored on the singleton Sanity `weddingDetails` document. Ceremony and reception are *two distinct blocks* (different venues, different times) in the display.
- **Calendar event** — For the "Add to Calendar" feature, the whole wedding is modelled as a *single combined event* (one ceremony-to-reception span), not two. The event is pinned to the ceremony venue with the reception described in its notes. This is intentional: it mirrors how the couple think of the day (one event) and keeps a guest's calendar uncluttered, even though the display shows two blocks.

## Story & Chapters

- **Story chapter** — A year-anchored entry in the love-story scroll, stored in Sanity as a `storyChapter` document. Each chapter has a `year` (between 2017 and 2027), a `caption`, and an image. Chapters are ordered manually by an `order` field.

## FAQ & Closing

- **FAQ** — A guest-facing question-and-answer entry, stored in Sanity as a standalone `faq` document with a `title` (the question) and a portable-text `body` (the answer). FAQs are ordered manually via `orderRank` and live as a top-level Studio list (alongside Pages), *not* inside the "Wedding Content" grouping. They surface as the **FAQ** scroll chapter, placed after RSVP and before Countdown.
- **Countdown** — The final scroll chapter, after FAQ. Before the wedding it is a live countdown to the moment the ceremony begins; the instant that moment passes it becomes a permanent celebration ("married") state for the rest of the site's life. It counts to an absolute instant, so the time remaining reads identically for every guest regardless of their location. (Formerly named "Completion" while it was a placeholder.)
- **Proposal chapter** — A `storyChapter` document with `isProposal = true` that represents the proposal moment. Today it has no `year` and renders in its own snap-scroll section between the year chapters and the wedding details. Planned to be merged into the year-2025 chapter with a multi-image gallery in a later phase.
- **8th anniversary** *(informal)* — Refers to the proposal year (2025), eight years after the couple started dating in 2017. Prefer "proposal chapter" in code and docs.
