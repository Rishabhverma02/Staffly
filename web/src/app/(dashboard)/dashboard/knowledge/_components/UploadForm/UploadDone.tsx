import { InlineLink } from "./UploadForm.styled";

/** After an upload: added, and which projects the AI found in it, to be checked before it suggests them. */
export function UploadDone({ found }: { found: string[] }) {
  if (!found.length) return <>Added. The AI can use it from the next message.</>;
  return (
    <>
      Added. Found {found.length === 1 ? "a project" : `${found.length} projects`} in it: {found.join(", ")}.{" "}
      <InlineLink href="/dashboard/projects">Check the details</InlineLink> before the AI suggests{" "}
      {found.length === 1 ? "it" : "them"}.
    </>
  );
}
