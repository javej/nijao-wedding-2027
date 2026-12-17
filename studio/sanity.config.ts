import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { presentationTool } from "sanity/presentation";
import { media } from "sanity-plugin-media";
import { schemaTypes } from "./schema-types";
import { resolve } from "./presentation/resolve";
import { structure } from "./structure";
import { guestLinkGenerator } from "./plugins/guest-link-generator";
import { rsvpDashboard } from "./plugins/rsvp-dashboard";
import { stampRsvpOnPublish } from "./lib/stampRsvpOnPublish";

// Define the actions that should be available for singleton documents
const singletonActions = new Set([
  "publish",
  "discardChanges",
  "restore",
  "unpublish",
]);

// Define the singleton document types — one document per type, not a list.
// These are surfaced directly from `structure.ts` via `S.editor().documentId(...)`.
const singletonTypes = new Set(["weddingDetails", "dressCode"]);

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || "your-project-id";
const dataset = process.env.SANITY_STUDIO_DATASET || "production";
const apiVersion = process.env.SANITY_STUDIO_API_VERSION || "2026-03-23";

const SANITY_STUDIO_PREVIEW_URL =
  process.env.SANITY_STUDIO_PREVIEW_URL || "http://localhost:3000";

export default defineConfig({
  title: "Jave & Nianne Wedding",
  projectId,
  dataset,
  schema: {
    types: schemaTypes,
    // Filter out singleton types from the global "New document" menu options
    templates: (templates) =>
      templates.filter(({ schemaType }) => !singletonTypes.has(schemaType)),
  },
  document: {
    // For singleton types, filter out actions that are not explicitly included
    // in the `singletonActions` list defined above
    actions: (input, context) => {
      if (singletonTypes.has(context.schemaType)) {
        return input.filter(({ action }) => action && singletonActions.has(action));
      }
      // Guests: stamp `rsvpUpdatedAt` when a hand-corrected RSVP is published.
      if (context.schemaType === "guest") {
        return input.map((action) =>
          action.action === "publish" ? stampRsvpOnPublish(action) : action,
        );
      }
      return input;
    },
  },
  plugins: [
    structureTool({ structure }),
    presentationTool({
      previewUrl: {
        origin: SANITY_STUDIO_PREVIEW_URL,
        draftMode: {
          enable: "/api/draft-mode/enable",
        },
      },
      resolve,
    }),
    // Vision is a tool that lets you query your content with GROQ in the studio
    // https://www.sanity.io/docs/the-vision-plugin
    visionTool({ defaultApiVersion: apiVersion }),
    media(),
    guestLinkGenerator(),
    rsvpDashboard(),
  ],
});
