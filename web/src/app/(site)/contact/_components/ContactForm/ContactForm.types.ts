/** What the visitor fills in. */
export type ContactFields = { name: string; business: string; city: string; phone: string; message: string };

export type ContactFormProps = {
  /** Called with the finished mailto: link. Leave out to open the visitor's email app (tests pass a spy). */
  onSend?: (href: string) => void;
};
