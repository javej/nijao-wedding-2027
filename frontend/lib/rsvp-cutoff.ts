/**
 * RSVP cutoff — December 13, 2026 PHT (extended from the original November 30
 * deadline). Keep the "What is the RSVP deadline?" FAQ in Sanity in step with
 * this date.
 *
 * December 13 is the last day guests can RSVP, so the cutoff is the *end* of
 * Dec 13 PHT — i.e. midnight at the start of Dec 14. `isRsvpClosed` then keeps
 * the form open through all of Dec 13 and flips closed on Dec 14, matching the
 * "closed on December 13" copy (the 13th was the deadline).
 *
 * After this instant, the server action rejects submissions and the slug page
 * renders closed-state UI. Both sides import this constant — never inline the
 * date literal anywhere else.
 */

export const RSVP_CUTOFF_ISO = "2026-12-14T00:00:00+08:00";
export const RSVP_CUTOFF_TIMESTAMP = Date.parse(RSVP_CUTOFF_ISO);

/** Closed-state copy, shared by the summary card, closed panel, and chat. */
export const RSVP_CLOSED_HEADLINE = "RSVPs closed on December 13.";
export const RSVP_CLOSED_FOLLOW_UP = "If something has come up, please message us directly.";

export function isRsvpClosed(now: number = Date.now()): boolean {
  return now >= RSVP_CUTOFF_TIMESTAMP;
}
