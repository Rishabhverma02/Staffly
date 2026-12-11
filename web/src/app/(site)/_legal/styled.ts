import styled from "styled-components";
import { Container } from "@/components/site/ui";

// Styles for the policy pages (privacy, terms, data deletion).

export const Masthead = styled.header`
  /* Starts under the see-through header, so the tint runs to the top of the page. */
  margin-top: calc(-1 * ${({ theme }) => theme.header});
  padding: calc(${({ theme }) => theme.header} + 96px) 0 64px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  background:
    radial-gradient(50% 120% at 100% 0%, rgba(124, 58, 237, 0.08), transparent 70%),
    radial-gradient(50% 120% at 0% 0%, rgba(37, 99, 235, 0.08), transparent 70%);

  h1 {
    margin: 0 0 20px;
    font-size: clamp(40px, 6vw, 72px);
    letter-spacing: -0.04em;
    line-height: 1.02;
  }

  ${({ theme }) => theme.mobile} {
    padding: calc(${({ theme }) => theme.header} + 56px) 0 40px;
  }
`;

export const Intro = styled.p`
  max-width: 680px;
  margin: 0 0 28px;
  font-size: 19px;
  line-height: 1.55;
  color: ${({ theme }) => theme.color.muted};
`;

export const Meta = styled.p`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 6px 14px;
  border-radius: ${({ theme }) => theme.radius.pill};
  background: ${({ theme }) => theme.color.surfaceStrong};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 13px;
  color: ${({ theme }) => theme.color.muted};
`;

export const Layout = styled(Container)`
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 80px;
  padding-top: 64px;
  padding-bottom: 128px;

  ${({ theme }) => theme.tablet} {
    grid-template-columns: minmax(0, 1fr);
    gap: 40px;
    padding-top: 40px;
    padding-bottom: 96px;
  }
`;

export const Aside = styled.aside`
  position: sticky;
  top: calc(${({ theme }) => theme.header} + 32px);
  align-self: start;
  max-height: calc(100vh - ${({ theme }) => theme.header} - 64px);
  overflow-y: auto;

  ${({ theme }) => theme.tablet} {
    position: static;
    max-height: none;
    padding: 20px;
    border-radius: ${({ theme }) => theme.radius.md};
    background: ${({ theme }) => theme.color.surface};
  }
`;

export const TocTitle = styled.h2`
  margin: 0 0 12px;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.faint};
`;

export const TocList = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  border-left: 1px solid ${({ theme }) => theme.color.line};

  a {
    display: block;
    margin-left: -1px;
    padding: 6px 0 6px 16px;
    border-left: 2px solid transparent;
    font-size: 14px;
    line-height: 1.4;
    color: ${({ theme }) => theme.color.muted};
    text-decoration: none;
    transition: color 0.2s ease, border-color 0.2s ease;
  }
  a:hover { color: ${({ theme }) => theme.color.ink}; }
  a[aria-current="true"] {
    color: ${({ theme }) => theme.color.ink};
    border-left-color: ${({ theme }) => theme.color.ink};
    font-weight: 500;
  }
`;

export const Related = styled.nav`
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid ${({ theme }) => theme.color.line};

  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  a { font-size: 14px; color: ${({ theme }) => theme.color.text}; text-decoration: none; }
  a:hover { color: ${({ theme }) => theme.color.ink}; text-decoration: underline; }
`;

export const Body = styled.article`
  max-width: 720px;
  font-size: 17px;
  line-height: 1.7;
  color: ${({ theme }) => theme.color.text};

  section {
    padding: 0 0 40px;
    margin: 0 0 40px;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
  }
  section:last-child { border-bottom: 0; margin-bottom: 0; }

  h2 {
    margin: 0 0 16px;
    font-size: clamp(22px, 2.4vw, 28px);
    letter-spacing: -0.02em;
  }
  p { margin: 0 0 16px; }
  p:last-child { margin-bottom: 0; }
  ul, ol { margin: 0 0 16px; padding-left: 22px; }
  li { margin-bottom: 8px; padding-left: 4px; }
  li::marker { color: ${({ theme }) => theme.color.faint}; }
  strong { color: ${({ theme }) => theme.color.ink}; font-weight: 500; }
`;
