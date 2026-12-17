"use client";

import type { ButtonHTMLAttributes } from "react";
import { ButtonBox, type ButtonSize, type ButtonVariant } from "./Button.styled";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({ variant = "secondary", size = "md", ...props }: ButtonProps) {
  return <ButtonBox $variant={variant} $size={size} {...props} />;
}
