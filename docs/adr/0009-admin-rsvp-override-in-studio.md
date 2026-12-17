# ADR 0009 — Administrators can correct a guest's RSVP in Studio

- **Status:** Accepted
- **Date:** 2026-12-17
- **Amends:** [ADR-0001](0001-sanity-as-rsvp-source-of-truth.md) — which made the RSVP fields read-only in Studio and "written exclusively by the server action"
- **Depends on:** [ADR-0002](0002-conditional-cross-mutation-linked-plus-ones.md) — linked plus-one cross-mutation

## Context

Under ADR-0001 the `guest` fields `rsvpStatus`, `rsvpUpdatedAt` and `openPlusOne` were locked in Studio. The only way to change an RSVP was for the guest to run the chat on their personalized page.

That stopped being enough once the RSVP deadline passed. Guests still tell the couple things by text or in person — "we can't make it after all", "I'm bringing my sister instead" — and the site refuses submissions after the cutoff. The couple had no supported way to make Sanity, the source of truth for headcount, match what they had been told. The workarounds (the Vision tool, a one-off script, temporarily moving the cutoff) are all easy to get wrong.

## Decision

**A Studio user with the `administrator` role can edit a guest's RSVP by hand.** Everyone else sees the fields locked, as before.

- `rsvpStatus` and `openPlusOne` use a `readOnly` callback that unlocks them for administrators only ([studio/lib/rsvpAdmin.ts](../../studio/lib/rsvpAdmin.ts)).
- `rsvpUpdatedAt` **stays read-only for everyone.** The guest Publish action is wrapped ([studio/lib/stampRsvpOnPublish.ts](../../studio/lib/stampRsvpOnPublish.ts)) so that publishing a guest whose RSVP differs from the published one stamps `rsvpUpdatedAt` with the current time. Publishing an unrelated edit (a name, a plate) stamps nothing.
- The site's server action is unchanged. It remains the only writer for guests' own submissions, and the cutoff still applies to it.

An administrator's edit is an **override**, not an RSVP submission:

- It is **not appended to the Sheets audit log.** The log records what guests submitted; Sanity's own document history records who changed the guest in Studio and when.
- It **sends no confirmation email.**
- It **does not cross-mutate a linked partner.** ADR-0002's convenience write belongs to the chat flow. To change both halves of a couple, edit both guest documents.
- It **is not subject to the RSVP cutoff.** That is the point.

## Consequences

### Positive

- The couple can keep the headcount truthful after the deadline without scripts or schema tricks.
- The RSVP Dashboard's "Updated" column and sort stay meaningful: a corrected RSVP sorts as recently changed.
- The guest's own page follows automatically. It reads the same fields, so a corrected guest sees the summary card for their new RSVP.

### Negative

- **The Sheets audit log is no longer a complete history of RSVP changes.** A guest whose row says "attending" may be "declined" in Sanity because of an override. Sanity was already authoritative (ADR-0001); the dashboard and its CSV export are the place to read headcount, not the Sheet.
- **The lock is a Studio form rule, not a permission.** `readOnly` stops the form from editing; it does not stop a non-administrator with write access from changing the field through the API or the Vision tool. Today the only people with write access are the couple, as administrators, so nothing is lost. If a non-administrator role with write access is ever added, enforce this with a role-level content rule in Sanity, not with the schema.
- **A stale draft can overwrite a guest's own submission.** Studio edits go through a draft. If a guest submits on the site while an administrator has an unpublished draft of that guest open, publishing the draft replaces the guest's newer answer. This risk already existed for contact and parking edits; it now also covers the RSVP. In practice it only matters while RSVPs are open — publish corrections promptly.
- **The timestamp is stamped only on Publish from the document form.** Changes made through the Vision tool or a script bypass it and must set `rsvpUpdatedAt` themselves.

### Rejected alternatives

- **Unlock the fields for every Studio user.** Simpler, but the lock exists to stop an accidental click from changing a headcount. Tying it to the administrator role keeps that protection for any future non-admin collaborator.
- **Make `rsvpUpdatedAt` hand-editable too.** It would be forgotten most of the time, leaving a corrected RSVP showing the time of the guest's original submission.
- **An "override RSVP" button in the RSVP Dashboard that also appends to Sheets.** A better audit trail, but it means giving the Studio a way to write to Google Sheets (a server endpoint and credentials) for a handful of corrections. Sanity's document history already answers "who changed this".
