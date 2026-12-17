import { describe, expect, it } from "vitest";
import { isAdministrator, rsvpChanged, rsvpReadOnly } from "./rsvpAdmin";

const user = (...roleNames: string[]) => ({
  roles: roleNames.map((name) => ({ name })),
});

describe("isAdministrator", () => {
  it("is true for a user holding the administrator role", () => {
    expect(isAdministrator(user("administrator"))).toBe(true);
  });

  it("is true when administrator is one of several roles", () => {
    expect(isAdministrator(user("editor", "administrator"))).toBe(true);
  });

  it("is false for other roles", () => {
    expect(isAdministrator(user("editor"))).toBe(false);
    expect(isAdministrator(user("viewer"))).toBe(false);
  });

  it("is false when there is no signed-in user or no roles", () => {
    expect(isAdministrator(null)).toBe(false);
    expect(isAdministrator(undefined)).toBe(false);
    expect(isAdministrator({})).toBe(false);
    expect(isAdministrator(user())).toBe(false);
  });
});

describe("rsvpReadOnly", () => {
  it("unlocks the RSVP fields for administrators only", () => {
    expect(rsvpReadOnly({ currentUser: user("administrator") })).toBe(false);
    expect(rsvpReadOnly({ currentUser: user("editor") })).toBe(true);
    expect(rsvpReadOnly({ currentUser: null })).toBe(true);
  });
});

describe("rsvpChanged", () => {
  it("is false when nothing about the RSVP differs", () => {
    const doc = {
      rsvpStatus: "attending",
      openPlusOne: { attending: true, firstName: "Jane", lastName: "Doe" },
    };
    expect(rsvpChanged({ ...doc }, { ...doc })).toBe(false);
  });

  it("is true when the status differs", () => {
    expect(
      rsvpChanged({ rsvpStatus: "declined" }, { rsvpStatus: "attending" }),
    ).toBe(true);
  });

  // The schema says "treat absence as pending", so a brand-new guest whose
  // draft carries the initial "pending" has not had their RSVP changed.
  it("treats a missing status, or a missing document, as pending", () => {
    expect(rsvpChanged({ rsvpStatus: "pending" }, null)).toBe(false);
    expect(rsvpChanged({ rsvpStatus: "pending" }, {})).toBe(false);
    expect(rsvpChanged({}, { rsvpStatus: "pending" })).toBe(false);
    expect(rsvpChanged({ rsvpStatus: "attending" }, null)).toBe(true);
  });

  it("is true when the open plus-one differs", () => {
    const published = {
      rsvpStatus: "attending",
      openPlusOne: { attending: true, firstName: "Jane", lastName: "Doe" },
    };
    expect(
      rsvpChanged(
        {
          rsvpStatus: "attending",
          openPlusOne: { attending: true, firstName: "Janet", lastName: "Doe" },
        },
        published,
      ),
    ).toBe(true);
    expect(rsvpChanged({ rsvpStatus: "attending" }, published)).toBe(true);
    expect(
      rsvpChanged(
        {
          rsvpStatus: "attending",
          openPlusOne: { attending: false, firstName: "Jane", lastName: "Doe" },
        },
        published,
      ),
    ).toBe(true);
  });

  // Studio leaves an empty object (or just a `_type`) behind when every
  // sub-field is cleared; that is the same RSVP as no plus-one at all.
  it("treats an emptied open plus-one the same as none", () => {
    expect(
      rsvpChanged(
        { rsvpStatus: "attending", openPlusOne: {} },
        { rsvpStatus: "attending" },
      ),
    ).toBe(false);
    expect(
      rsvpChanged(
        { rsvpStatus: "attending", openPlusOne: { firstName: "  " } },
        { rsvpStatus: "attending", openPlusOne: null },
      ),
    ).toBe(false);
  });

  it("ignores changes to anything that is not the RSVP", () => {
    expect(
      rsvpChanged(
        { rsvpStatus: "attending", email: "new@example.com" },
        { rsvpStatus: "attending", email: "old@example.com" },
      ),
    ).toBe(false);
  });

  it("is false when there is no draft to publish", () => {
    expect(rsvpChanged(null, { rsvpStatus: "attending" })).toBe(false);
  });
});
