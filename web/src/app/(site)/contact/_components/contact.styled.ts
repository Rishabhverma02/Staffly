import styled from "styled-components";
import { buttonStyles, Container, type ButtonProps } from "@/components/site/ui";

// Styles for the contact page.

export const HeroWrap = styled.header`
  /* Starts under the see-through header, so the tint runs to the top of the page. */
  margin-top: calc(-1 * ${({ theme }) => theme.header});
  padding: calc(${({ theme }) => theme.header} + 96px) 0 72px;
  background:
    radial-gradient(45% 120% at 0% 0%, rgba(37, 99, 235, 0.1), transparent 70%),
    radial-gradient(45% 120% at 100% 0%, rgba(14, 165, 164, 0.08), transparent 70%);

  h1 {
    margin: 0 0 20px;
    font-size: clamp(44px, 7vw, 84px);
    letter-spacing: -0.045em;
    line-height: 1;
  }
  p {
    max-width: 620px;
    margin: 0;
    font-size: clamp(17px, 1.8vw, 20px);
    color: ${({ theme }) => theme.color.muted};
  }

  ${({ theme }) => theme.mobile} {
    padding: calc(${({ theme }) => theme.header} + 56px) 0 48px;
  }
`;

export const Grid = styled(Container)`
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: 32px;
  padding-bottom: 128px;

  ${({ theme }) => theme.tablet} {
    grid-template-columns: minmax(0, 1fr);
    padding-bottom: 96px;
  }
`;

export const FormCard = styled.form`
  padding: 40px;
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.white};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line}, ${({ theme }) => theme.shadow.card};

  h2 { margin: 0 0 8px; font-size: 26px; }
  > p { margin: 0 0 32px; color: ${({ theme }) => theme.color.muted}; }

  ${({ theme }) => theme.mobile} {
    padding: 24px;
    border-radius: ${({ theme }) => theme.radius.md};
  }
`;

export const Fields = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;

  ${({ theme }) => theme.mobile} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Field = styled.label<{ $wide?: boolean }>`
  display: grid;
  gap: 8px;
  grid-column: ${({ $wide }) => ($wide ? "1 / -1" : "auto")};
  font-size: 14px;
  font-weight: 500;
  color: ${({ theme }) => theme.color.ink};

  span small { font-weight: 400; color: ${({ theme }) => theme.color.faint}; }

  input,
  textarea {
    width: 100%;
    padding: 12px 16px;
    border: 0;
    border-radius: 14px;
    background: ${({ theme }) => theme.color.surface};
    box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line};
    font: inherit;
    font-weight: 400;
    font-size: 16px;
    color: ${({ theme }) => theme.color.ink};
    transition: box-shadow 0.2s ease, background 0.2s ease;
  }
  textarea { min-height: 140px; resize: vertical; }
  input::placeholder,
  textarea::placeholder { color: ${({ theme }) => theme.color.faint}; }
  input:hover,
  textarea:hover { box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.lineStrong}; }
  input:focus,
  textarea:focus {
    outline: none;
    background: ${({ theme }) => theme.color.white};
    box-shadow: inset 0 0 0 2px ${({ theme }) => theme.color.brand};
  }
`;

export const Submit = styled.button<ButtonProps>`
  ${buttonStyles}
`;

export const FormFoot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 24px;
  margin-top: 28px;

  p { margin: 0; font-size: 14px; color: ${({ theme }) => theme.color.faint}; }
`;

export const Side = styled.div`
  display: grid;
  gap: 16px;
  align-content: start;
`;

export const InfoCard = styled.div`
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 16px;
  align-items: center;
  padding: 24px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.surface};

  > span {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: ${({ theme }) => theme.color.white};
    color: ${({ theme }) => theme.color.ink};
    box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line};
  }
  svg { width: 20px; height: 20px; }
  h3 {
    margin: 0 0 2px;
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${({ theme }) => theme.color.faint};
  }
  p { margin: 0; color: ${({ theme }) => theme.color.ink}; overflow-wrap: anywhere; }
`;

export const GuideCard = styled.div`
  padding: 28px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.night};
  color: rgba(255, 255, 255, 0.72);

  h3 { margin: 0 0 16px; font-size: 20px; color: #fff; }
  ol { margin: 0; padding: 0; list-style: none; display: grid; gap: 14px; counter-reset: guide; }
  li {
    counter-increment: guide;
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr);
    gap: 12px;
    font-size: 15px;
  }
  li::before {
    content: counter(guide, decimal-leading-zero);
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 12px;
    padding-top: 3px;
    color: rgba(255, 255, 255, 0.45);
  }
  p { margin: 20px 0 0; font-size: 14px; }
  a { color: #93c5fd; }
  a:hover { color: #bfdbfe; }
`;
