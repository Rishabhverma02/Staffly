"use client";

import { FileUp, Upload } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui";
import { formatBytes } from "@/lib/format";
import { UPLOAD_EXTENSIONS } from "@/lib/knowledge";
import { Feedback } from "../Feedback";
import { FormStack, Outcome, SubmitRow } from "../shared.styled";
import { UploadDone } from "./UploadDone";
import { DropHint, DropTitle, DropZone, FileInput } from "./UploadForm.styled";
import { useUploadForm } from "./useUploadForm";

/** Pick or drop a file; the AI reads it and can use it from the next message. */
export function UploadForm() {
  const { file, tooBig, dragging, drop, choose, input, result, pending, submit } = useUploadForm();
  const id = useId();

  return (
    <FormStack onSubmit={submit} aria-label="Upload a file">
      <DropZone htmlFor={`${id}-file`} $dragging={dragging} {...drop}>
        <Upload aria-hidden />
        <DropTitle>{file ? file.name : "Drop a brochure, price list or FAQ here, or click to choose"}</DropTitle>
        <DropHint>
          {file ? formatBytes(file.size) : "PDF (with selectable text), Word (.docx) or text files, up to 10 MB"}
        </DropHint>
        <FileInput
          ref={input}
          id={`${id}-file`}
          name="file"
          type="file"
          accept={UPLOAD_EXTENSIONS.join(",")}
          onChange={(e) => choose(e.target.files)}
        />
      </DropZone>
      <SubmitRow>
        <Button type="submit" variant="primary" size="sm" disabled={!file || tooBig || pending}>
          <FileUp aria-hidden /> {pending ? "Reading and indexing…" : "Upload"}
        </Button>
        {tooBig ? (
          <Outcome role="alert" $failed>
            The file is larger than 10 MB.
          </Outcome>
        ) : (
          <Feedback result={result} done={<UploadDone found={result?.ok ? result.projectsFound : []} />} />
        )}
      </SubmitRow>
    </FormStack>
  );
}
