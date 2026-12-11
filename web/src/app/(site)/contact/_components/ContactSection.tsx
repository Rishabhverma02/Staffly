"use client";

import { ContactForm } from "./ContactForm";
import { Grid } from "./contact.styled";
import { Guidance } from "./Guidance";

export function ContactSection() {
  return (
    <Grid>
      <ContactForm />
      <Guidance />
    </Grid>
  );
}
