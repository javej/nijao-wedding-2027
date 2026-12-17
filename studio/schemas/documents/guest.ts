import { defineField, defineType } from "sanity";
import { User } from "lucide-react";
import { fullName } from "../../lib/guestName";
import { rsvpReadOnly } from "../../lib/rsvpAdmin";

export default defineType({
  name: "guest",
  title: "Guest",
  type: "document",
  icon: User,
  fieldsets: [
    {
      name: "contact",
      title: "Contact",
      options: { collapsible: true, collapsed: false },
    },
    {
      name: "parking",
      title: "Parking",
      options: { collapsible: true, collapsed: false },
    },
    {
      name: "rsvp",
      title: "RSVP (set by the site — administrators can correct it)",
      options: { collapsible: true, collapsed: true },
    },
  ],
  fields: [
    defineField({
      name: "firstName",
      title: "First Name",
      type: "string",
      description: "Guest's first name — used in the personalized arrival greeting when no nickname is set.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "lastName",
      title: "Last Name",
      type: "string",
      description:
        "Guest's last name. Shown in the Studio guest list, RSVP Dashboard, and Guest Links tool to tell guests with the same first name apart. Not used on the public site or in the RSVP/email flow.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "nickname",
      title: "Nickname",
      type: "string",
      description:
        "Optional. Shown in the arrival greeting (\"Welcome, <nickname>\") in place of the first name. Leave empty to greet by first name.",
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "text",
      rows: 3,
      description:
        "Optional. Internal note about this guest — included as a column in the RSVP export sheet. Not shown on the site.",
    }),
    defineField({
      name: "email",
      title: "Email",
      type: "string",
      fieldset: "contact",
      description:
        "Guest's email for the RSVP confirmation. Filled by the site when the guest RSVPs — you may add or correct it.",
      validation: (rule) =>
        rule.custom((value) => {
          if (!value) return true;
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
            ? true
            : "Enter a valid email address.";
        }),
    }),
    defineField({
      name: "mobile",
      title: "Mobile",
      type: "string",
      fieldset: "contact",
      description:
        "PH mobile in E.164 format: +639XXXXXXXXX (e.g. +639171234567). Filled by the site when the guest RSVPs — you may add or correct it for the SMS blast.",
      validation: (rule) =>
        rule.custom((value) => {
          if (!value) return true;
          return /^\+639\d{9}$/.test(value.trim())
            ? true
            : "Use E.164 format: +639XXXXXXXXX.";
        }),
    }),
    defineField({
      name: "parking",
      title: "Parking",
      type: "object",
      fieldset: "parking",
      description:
        "How the guest answered the car plate question in the RSVP chat. Filled by the site — you may add or correct it when a guest texts you their plate. Leave empty if they were never asked.",
      fields: [
        defineField({
          name: "status",
          title: "Status",
          type: "string",
          options: {
            list: [
              { title: "Plate provided", value: "plate" },
              { title: "Not sure yet", value: "unsure" },
              { title: "Not driving", value: "none" },
            ],
            layout: "radio",
          },
        }),
        defineField({
          name: "plate",
          title: "Car Plate",
          type: "string",
          description: "Uppercase, e.g. ABC 1234. Shown back to the guest on their RSVP summary.",
          hidden: ({ parent }) => parent?.status !== "plate",
          validation: (rule) =>
            rule.custom((value, context) => {
              const status = (context.parent as { status?: string } | undefined)?.status;
              if (status !== "plate") return true;
              if (!value) return "Enter the plate, or change the status.";
              const compact = value.trim().toUpperCase().replace(/[\s\-.]+/g, "");
              if (!/^[A-Z0-9]{4,10}$/.test(compact) || !/[A-Z]/.test(compact) || !/\d/.test(compact)) {
                return "Use letters and digits only, e.g. ABC 1234.";
              }
              return true;
            }),
        }),
      ],
    }),
    defineField({
      name: "slug",
      title: "Personalized URL Slug",
      type: "slug",
      description:
        "Non-guessable random token for the guest's personalized URL. Click Generate once — the slug is locked after creation to prevent breaking already-shared links.",
      options: {
        source: "firstName",
        maxLength: 10,
        slugify: () => {
          const array = new Uint8Array(8);
          crypto.getRandomValues(array);
          const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
          return Array.from(array, (b) => chars[b % 36]).join("");
        },
        isUnique: (value, context) => context.defaultIsUnique(value, context),
      },
      // Lock the slug only once the guest is published (i.e. invitations may have
      // been shared). Drafts stay editable so typos can be regenerated before send.
      readOnly: ({ document }) =>
        Boolean(
          document?._id &&
            !(document._id as string).startsWith("drafts.") &&
            document?.slug,
        ),
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "plusOneEligible",
      title: "Plus-One Eligible",
      type: "boolean",
      description:
        "Allow this guest to bring a plus-one when they RSVP. Leave off for single invites.",
      initialValue: false,
    }),
    defineField({
      name: "plusOneType",
      title: "Plus-One Type",
      type: "string",
      description:
        "Linked: partner is a known guest with their own invite. Open: guest can bring anyone and enter a name during RSVP.",
      options: {
        list: [
          { title: "Linked", value: "linked" },
          { title: "Open", value: "open" },
        ],
        layout: "radio",
      },
      hidden: ({ document }) => !document?.plusOneEligible,
      validation: (rule) =>
        rule.custom((value, context) => {
          if (context.document?.plusOneEligible && !value)
            return "Required when plus-one is eligible";
          return true;
        }),
    }),
    defineField({
      name: "plusOneLinkedGuest",
      title: "Plus-One Linked Guest",
      type: "reference",
      to: [{ type: "guest" }],
      description:
        "The partner guest whose name will appear in the RSVP prompt (e.g., \"Will [partner] be joining you?\").",
      hidden: ({ document }) =>
        !document?.plusOneEligible || document?.plusOneType !== "linked",
      validation: (rule) =>
        rule.custom((value: { _ref?: string } | undefined, context) => {
          const eligible = context.document?.plusOneEligible;
          const type = context.document?.plusOneType;
          if (eligible && type === "linked" && !value)
            return "Required for linked plus-one";
          if (value?._ref && context.document?._id) {
            const selfId = (context.document._id as string).replace(
              /^drafts\./,
              "",
            );
            if (value._ref === selfId)
              return "A guest can't be linked as their own plus-one.";
          }
          return true;
        }),
    }),
    defineField({
      name: "rsvpStatus",
      title: "RSVP Status",
      type: "string",
      description:
        "Current RSVP state. Written by the site when the guest submits; absence means 'pending'. Administrators can correct it here, e.g. when a guest answers by text. A correction made here is not added to the Google Sheets audit log and sends no confirmation email.",
      fieldset: "rsvp",
      // ADR-0009: administrators may override; everyone else sees it locked.
      readOnly: rsvpReadOnly,
      options: {
        list: [
          { title: "Pending", value: "pending" },
          { title: "Attending", value: "attending" },
          { title: "Declined", value: "declined" },
        ],
        layout: "radio",
      },
      initialValue: "pending",
    }),
    defineField({
      name: "rsvpUpdatedAt",
      title: "RSVP Updated At",
      type: "datetime",
      description:
        "When the RSVP last changed. Set by the site on a guest's submission, and stamped automatically when an administrator publishes a corrected RSVP.",
      fieldset: "rsvp",
      readOnly: true,
    }),
    defineField({
      name: "openPlusOne",
      title: "Open Plus-One",
      type: "object",
      description:
        "Captured plus-one details when this guest brought someone via the 'open' plus-one flow. First and last name are asked separately so the plus-one appears as their own line in the RSVP export. Administrators can correct it; untick Attending to remove the plus-one.",
      fieldset: "rsvp",
      // Read-only cascades to the fields inside, so it is set once here.
      readOnly: rsvpReadOnly,
      hidden: ({ document }) => document?.plusOneType !== "open",
      validation: (rule) =>
        // First name only: plus-ones captured before the name was split into
        // two fields may have no last name, and must stay publishable.
        rule.custom((value: { attending?: boolean; firstName?: string } | undefined) => {
          if (!value?.attending) return true;
          return value.firstName?.trim()
            ? true
            : "Enter the plus-one's first name, or untick Attending.";
        }),
      fields: [
        defineField({
          name: "attending",
          title: "Attending",
          type: "boolean",
        }),
        defineField({
          name: "firstName",
          title: "First Name",
          type: "string",
        }),
        defineField({
          name: "lastName",
          title: "Last Name",
          type: "string",
        }),
      ],
    }),
  ],
  preview: {
    select: {
      firstName: "firstName",
      lastName: "lastName",
      slug: "slug.current",
      plusOneEligible: "plusOneEligible",
      plusOneType: "plusOneType",
      linkedFirstName: "plusOneLinkedGuest.firstName",
    },
    prepare({ firstName, lastName, slug, plusOneEligible, plusOneType, linkedFirstName }) {
      let subtitle = slug ? `/${slug}` : "(no slug yet)";
      if (plusOneEligible) {
        if (plusOneType === "linked" && linkedFirstName) {
          subtitle += `  •  +1 linked: ${linkedFirstName}`;
        } else if (plusOneType === "open") {
          subtitle += "  •  +1 open";
        } else {
          subtitle += "  •  +1 eligible";
        }
      }
      return {
        title: fullName({ firstName, lastName }) || "(no name)",
        subtitle,
      };
    },
  },
  orderings: [
    {
      title: "First name, A–Z",
      name: "firstNameAsc",
      by: [{ field: "firstName", direction: "asc" }],
    },
    {
      title: "First name, Z–A",
      name: "firstNameDesc",
      by: [{ field: "firstName", direction: "desc" }],
    },
    {
      title: "Last name, A–Z",
      name: "lastNameAsc",
      by: [
        { field: "lastName", direction: "asc" },
        { field: "firstName", direction: "asc" },
      ],
    },
    {
      title: "Last name, Z–A",
      name: "lastNameDesc",
      by: [
        { field: "lastName", direction: "desc" },
        { field: "firstName", direction: "desc" },
      ],
    },
  ],
});
