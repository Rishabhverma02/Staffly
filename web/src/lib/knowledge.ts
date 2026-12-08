// Knowledge base limits shared by the upload form and its Server Action.

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // the API's limit; next.config.ts allows a bit more
export const UPLOAD_EXTENSIONS = [".pdf", ".docx", ".txt", ".md", ".csv"];
