"use client";

import { ContactForm } from "./ContactForm";
import { Grid } from "./ContactSection.styled";
import { Guidance } from "./Guidance";

export function ContactSection() {
  return (
    <Grid>
      <ContactForm />
      <Guidance />
    </Grid>
  );
}
