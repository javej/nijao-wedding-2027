/**
 * RSVP cutoff — January 3, 2027 PHT (extended twice: from the original
 * November 30 deadline to December 13, then to January 3). Keep the "What is
 * the RSVP deadline?" FAQ in Sanity in step with this date.
 *
 * January 3 is the last day guests can RSVP, so the cutoff is the *end* of
 * Jan 3 PHT — i.e. midnight at the start of Jan 4. `isRsvpClosed` then keeps
 * the form open through all of Jan 3 and flips closed on Jan 4, matching the
 * "closed on January 3" copy (the 3rd was the deadline).
 *
 * After this instant, the server action rejects submissions and the slug page
 * renders closed-state UI. Both sides import this constant — never inline the
 * date literal anywhere else.
 */

export const RSVP_CUTOFF_ISO = "2027-01-04T00:00:00+08:00";
export const RSVP_CUTOFF_TIMESTAMP = Date.parse(RSVP_CUTOFF_ISO);

/** Closed-state copy, shared by the summary card, closed panel, and chat. */
export const RSVP_CLOSED_HEADLINE = "RSVPs closed on January 3.";
export const RSVP_CLOSED_FOLLOW_UP = "If something has come up, please message us directly.";

export function isRsvpClosed(now: number = Date.now()): boolean {
  return now >= RSVP_CUTOFF_TIMESTAMP;
}
