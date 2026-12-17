// Who may correct a guest's RSVP by hand in Studio, and how to tell that an
// RSVP actually changed. See ADR-0009.

type RoleHolder = { roles?: ReadonlyArray<{ name: string }> | null };

const ADMINISTRATOR_ROLE = "administrator";

export function isAdministrator(user: RoleHolder | null | undefined): boolean {
  return Boolean(user?.roles?.some((role) => role.name === ADMINISTRATOR_ROLE));
}

/** `readOnly` callback for the RSVP fields: locked for everyone but administrators. */
export function rsvpReadOnly({
  currentUser,
}: {
  currentUser?: RoleHolder | null;
}): boolean {
  return !isAdministrator(currentUser);
}

// Loose on purpose: callers pass whole guest documents straight from Studio.
type RsvpFields = Record<string, unknown>;

const trimmed = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

// One comparable string per RSVP. A missing status is "pending" (as the schema
// documents), and an open plus-one with nothing filled in is no plus-one.
function rsvpFingerprint(doc: RsvpFields | null | undefined): string {
  const plusOne =
    typeof doc?.openPlusOne === "object" && doc.openPlusOne !== null
      ? (doc.openPlusOne as Record<string, unknown>)
      : undefined;
  return JSON.stringify([
    trimmed(doc?.rsvpStatus) || "pending",
    plusOne?.attending === true,
    trimmed(plusOne?.firstName),
    trimmed(plusOne?.lastName),
  ]);
}

/** True when publishing `draft` over `published` would change the guest's RSVP. */
export function rsvpChanged(
  draft: RsvpFields | null | undefined,
  published: RsvpFields | null | undefined,
): boolean {
  if (!draft) return false;
  return rsvpFingerprint(draft) !== rsvpFingerprint(published);
}
