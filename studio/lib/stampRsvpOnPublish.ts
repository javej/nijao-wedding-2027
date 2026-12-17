import {
  useDocumentOperation,
  type DocumentActionComponent,
  type DocumentActionProps,
} from "sanity";
import { rsvpChanged } from "./rsvpAdmin";

/**
 * Wraps the built-in Publish action for guests so that a hand-edited RSVP gets
 * the same `rsvpUpdatedAt` stamp the site writes on a guest's own submission
 * (ADR-0009). Without it the RSVP Dashboard's "Updated" column and sort would
 * show the time of the guest's last submission, not of the correction.
 *
 * Publishing a guest whose RSVP is untouched (a name or plate fix) stamps
 * nothing.
 */
export function stampRsvpOnPublish(
  originalPublish: DocumentActionComponent,
): DocumentActionComponent {
  const PublishGuest: DocumentActionComponent = (props: DocumentActionProps) => {
    const originalResult = originalPublish(props);
    const { patch } = useDocumentOperation(props.id, props.type);

    if (!originalResult) return null;

    return {
      ...originalResult,
      onHandle: () => {
        if (rsvpChanged(props.draft, props.published)) {
          patch.execute([{ set: { rsvpUpdatedAt: new Date().toISOString() } }]);
        }
        originalResult.onHandle?.();
      },
    };
  };
  PublishGuest.action = originalPublish.action;
  PublishGuest.displayName = "PublishGuest";
  return PublishGuest;
}
