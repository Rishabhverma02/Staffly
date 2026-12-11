import styled, { css, keyframes } from "styled-components";
import { Container } from "@/components/site/ui";

// Styles for the home page sections. Imported only by the client components in this folder.

/* ------------------------------------------------------------------ Hero */

export const HeroWrap = styled.section`
  position: relative;
  overflow: hidden;
  margin-top: calc(-1 * ${({ theme }) => theme.header});
  padding-top: calc(${({ theme }) => theme.header} + 96px);

  ${({ theme }) => theme.mobile} {
    padding-top: calc(${({ theme }) => theme.header} + 56px);
  }
`;

export const ParticleCanvas = styled.canvas`
  position: absolute;
  inset: 0 0 auto 0;
  width: 100%;
  height: 860px;
  pointer-events: none;
  mask-image: linear-gradient(180deg, #000 55%, transparent 100%);
  -webkit-mask-image: linear-gradient(180deg, #000 55%, transparent 100%);
`;

export const HeroInner = styled(Container)`
  position: relative;
  z-index: 1;
  text-align: center;
`;

const rise = keyframes`
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: none; }
`;

const entrance = (delay: number) => css`
  animation: ${rise} 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) both;
  animation-delay: ${delay}ms;
`;

export const Badge = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 32px;
  padding: 6px 14px 6px 6px;
  border-radius: ${({ theme }) => theme.radius.pill};
  background: rgba(255, 255, 255, 0.85);
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line};
  font-size: 14px;
  color: ${({ theme }) => theme.color.text};
  text-decoration: none;
  backdrop-filter: blur(6px);
  ${entrance(0)}

  &:hover { color: ${({ theme }) => theme.color.ink}; box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.lineStrong}; }
  b {
    padding: 2px 10px;
    border-radius: ${({ theme }) => theme.radius.pill};
    background: ${({ theme }) => theme.color.ink};
    color: #fff;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
  }
  svg { flex: none; width: 14px; height: 14px; }

  ${({ theme }) => theme.mobile} {
    font-size: 13px;
    text-align: left;
  }
`;

export const HeroTitle = styled.h1`
  max-width: 1000px;
  margin: 0 auto 28px;
  font-size: clamp(44px, 8vw, 96px);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.045em;
  ${entrance(80)}
`;

export const HeroText = styled.p`
  max-width: 620px;
  margin: 0 auto 40px;
  font-size: clamp(17px, 1.8vw, 21px);
  line-height: 1.5;
  color: ${({ theme }) => theme.color.muted};
  ${entrance(160)}
`;

export const HeroActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
  ${entrance(240)}
`;

export const HeroNote = styled.p`
  margin: 24px 0 0;
  font-size: 14px;
  color: ${({ theme }) => theme.color.faint};
  ${entrance(300)}
`;

/* ------------------------------------------------------- Product preview */

export const PreviewStage = styled(Container)`
  position: relative;
  z-index: 1;
  margin-top: 88px;
  ${entrance(380)}

  ${({ theme }) => theme.mobile} {
    margin-top: 56px;
  }
`;

export const PreviewFrame = styled.figure`
  margin: 0;
  padding: 12px;
  border-radius: ${({ theme }) => theme.radius.lg};
  background:
    radial-gradient(120% 80% at 0% 0%, rgba(37, 99, 235, 0.18), transparent 60%),
    radial-gradient(120% 80% at 100% 100%, rgba(124, 58, 237, 0.16), transparent 60%),
    ${({ theme }) => theme.color.surface};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line};

  ${({ theme }) => theme.mobile} {
    padding: 8px;
    border-radius: ${({ theme }) => theme.radius.md};
  }
`;

export const Window = styled.div`
  overflow: hidden;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.white};
  box-shadow: ${({ theme }) => theme.shadow.float};

  ${({ theme }) => theme.mobile} {
    border-radius: 14px;
  }
`;

export const WindowBar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 16px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  font-size: 13px;
  color: ${({ theme }) => theme.color.faint};

  i {
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: ${({ theme }) => theme.color.lineStrong};
  }
  span { margin-left: 12px; }
`;

export const WindowBody = styled.div`
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr) 280px;
  height: 540px;

  ${({ theme }) => theme.tablet} {
    grid-template-columns: 220px minmax(0, 1fr);
  }
  ${({ theme }) => theme.mobile} {
    grid-template-columns: minmax(0, 1fr);
    height: auto;
  }
`;

export const Pane = styled.div<{ $hideBelow?: "tablet" | "mobile" }>`
  min-width: 0;
  border-right: 1px solid ${({ theme }) => theme.color.line};
  &:last-child { border-right: 0; }

  ${({ $hideBelow, theme }) =>
    $hideBelow &&
    css`
      ${theme[$hideBelow]} { display: none; }
    `}
`;

export const PaneTitle = styled.div`
  padding: 16px 18px 10px;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.faint};
`;

const tones = {
  green: { bg: "#e6f6ec", fg: "#137333" },
  blue: { bg: "#e8f0fe", fg: "#1a56db" },
  amber: { bg: "#fef3e0", fg: "#b45309" },
};

export const Pill = styled.span<{ $tone: keyof typeof tones }>`
  display: inline-block;
  padding: 2px 8px;
  border-radius: ${({ theme }) => theme.radius.pill};
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
  background: ${({ $tone }) => tones[$tone].bg};
  color: ${({ $tone }) => tones[$tone].fg};
`;

export const LeadRow = styled.div<{ $active?: boolean }>`
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 10px;
  align-items: center;
  margin: 2px 8px;
  padding: 10px;
  border-radius: 12px;
  background: ${({ $active, theme }) => ($active ? theme.color.surfaceStrong : "transparent")};

  > div { min-width: 0; }
  strong {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 14px;
    font-weight: 500;
    color: ${({ theme }) => theme.color.ink};
  }
  p {
    margin: 2px 0 0;
    font-size: 13px;
    color: ${({ theme }) => theme.color.muted};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

export const Avatar = styled.span<{ $color?: string }>`
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: ${({ $color }) => $color ?? "#e8eaed"};
  color: #fff;
  font-size: 13px;
  font-weight: 600;
`;

export const ChatPane = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: ${({ theme }) => theme.color.chat};
`;

export const ChatHead = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: ${({ theme }) => theme.color.whatsapp};
  color: #fff;

  strong { display: block; font-size: 14px; font-weight: 500; }
  small { font-size: 12px; opacity: 0.8; }
`;

export const ChatBody = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px;
  overflow: hidden;
`;

const bubbleIn = keyframes`
  from { opacity: 0; transform: translateY(8px) scale(0.98); }
  to { opacity: 1; transform: none; }
`;

export const Bubble = styled.p<{ $out?: boolean; $index: number }>`
  position: relative;
  margin: 0;
  max-width: 82%;
  padding: 8px 12px 18px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.45;
  color: #111b21;
  align-self: ${({ $out }) => ($out ? "flex-end" : "flex-start")};
  background: ${({ $out, theme }) => ($out ? theme.color.chatOut : theme.color.white)};
  border-top-${({ $out }) => ($out ? "right" : "left")}-radius: 4px;
  box-shadow: 0 1px 1px rgba(0, 0, 0, 0.06);
  animation: ${bubbleIn} 0.5s ease both;
  animation-delay: ${({ $index }) => 700 + $index * 260}ms;

  time {
    position: absolute;
    right: 10px;
    bottom: 3px;
    font-size: 10px;
    color: #667781;
  }
`;

export const Facts = styled.dl`
  margin: 0;
  padding: 0 18px;

  div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
    font-size: 14px;
  }
  dt { color: ${({ theme }) => theme.color.muted}; }
  dd { margin: 0; color: ${({ theme }) => theme.color.ink}; font-weight: 500; text-align: right; }
`;

export const VisitCard = styled.div`
  margin: 18px;
  padding: 16px;
  border-radius: 16px;
  background: ${({ theme }) => theme.color.brandSoft};
  color: ${({ theme }) => theme.color.ink};

  small {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: ${({ theme }) => theme.color.brand};
    font-weight: 500;
  }
  strong { display: block; margin-top: 8px; font-size: 16px; font-weight: 500; }
  p { margin: 2px 0 0; font-size: 13px; color: ${({ theme }) => theme.color.muted}; }
  svg { width: 14px; height: 14px; }
`;

export const PreviewCaption = styled.figcaption`
  padding: 14px 8px 2px;
  text-align: center;
  font-size: 13px;
  color: ${({ theme }) => theme.color.faint};
`;

export const Trust = styled.ul`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px 40px;
  list-style: none;
  margin: 56px 0 0;
  padding: 0 0 8px;

  li {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
    color: ${({ theme }) => theme.color.muted};
  }
  svg { width: 18px; height: 18px; color: ${({ theme }) => theme.color.ink}; }
`;

/* --------------------------------------------------------------- Problem */

export const Statement = styled.p`
  max-width: 1000px;
  margin: 0 0 80px;
  font-size: clamp(30px, 4.4vw, 56px);
  font-weight: 500;
  line-height: 1.12;
  letter-spacing: -0.035em;
  color: ${({ theme }) => theme.color.faint};
  text-wrap: balance;

  strong { font-weight: 500; color: ${({ theme }) => theme.color.ink}; }

  ${({ theme }) => theme.mobile} {
    margin-bottom: 48px;
  }
`;

export const CardGrid = styled.div<{ $cols?: number }>`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(${({ $cols }) => $cols ?? 3}, minmax(0, 1fr));

  ${({ theme }) => theme.tablet} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const PlainCard = styled.article`
  padding: 32px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.white};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line};

  h3 { margin: 24px 0 8px; font-size: 20px; }
  p { margin: 0; color: ${({ theme }) => theme.color.muted}; }
`;

export const IconBadge = styled.span<{ $onDark?: boolean }>`
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: ${({ $onDark, theme }) => ($onDark ? "rgba(255,255,255,0.08)" : theme.color.surfaceStrong)};
  color: ${({ $onDark, theme }) => ($onDark ? "#fff" : theme.color.ink)};

  svg { width: 20px; height: 20px; }
`;

/* -------------------------------------------------------------- Features */

export const Bento = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(3, minmax(0, 1fr));

  ${({ theme }) => theme.tablet} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  ${({ theme }) => theme.mobile} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const BentoCard = styled.article<{ $span?: number }>`
  display: flex;
  flex-direction: column;
  gap: 32px;
  grid-column: span ${({ $span }) => $span ?? 1};
  min-height: 300px;
  padding: 32px;
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.surface};
  transition: background 0.3s ease;

  &:hover { background: ${({ theme }) => theme.color.surfaceStrong}; }
  h3 { margin: 0 0 8px; font-size: 22px; }
  p { margin: 0; color: ${({ theme }) => theme.color.muted}; max-width: 440px; }

  ${({ theme }) => theme.tablet} {
    grid-column: span ${({ $span }) => Math.min($span ?? 1, 2)};
  }
  ${({ theme }) => theme.mobile} {
    grid-column: span 1;
    min-height: 0;
    padding: 24px;
  }
`;

export const CardText = styled.div`
  margin-top: auto;
`;

export const Visual = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px;
`;

export const Chip = styled.span<{ $strong?: boolean }>`
  padding: 8px 14px;
  border-radius: ${({ theme }) => theme.radius.pill};
  font-size: 15px;
  background: ${({ $strong, theme }) => ($strong ? theme.color.ink : theme.color.white)};
  color: ${({ $strong, theme }) => ($strong ? "#fff" : theme.color.ink)};
  box-shadow: ${({ $strong, theme }) => ($strong ? "none" : `inset 0 0 0 1px ${theme.color.line}`)};
`;

export const Timeline = styled.ol`
  display: grid;
  gap: 10px;
  width: 100%;
  max-width: 440px;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    border-radius: 14px;
    background: ${({ theme }) => theme.color.white};
    box-shadow: ${({ theme }) => theme.shadow.card};
    font-size: 14px;
    color: ${({ theme }) => theme.color.ink};
  }
  li span { display: inline-flex; align-items: center; gap: 10px; }
  time { font-family: ${({ theme }) => theme.font.mono}; font-size: 12px; color: ${({ theme }) => theme.color.faint}; }
  svg { width: 16px; height: 16px; color: ${({ theme }) => theme.color.brand}; }
`;

export const MiniInbox = styled.ul`
  display: grid;
  gap: 8px;
  width: 100%;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) auto;
    gap: 12px;
    align-items: center;
    padding: 10px 14px;
    border-radius: 14px;
    background: ${({ theme }) => theme.color.white};
    box-shadow: ${({ theme }) => theme.shadow.card};
    font-size: 14px;
    color: ${({ theme }) => theme.color.ink};
  }
  li > span:nth-child(2) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  ${Avatar} { width: 30px; height: 30px; font-size: 12px; }
`;

/* ----------------------------------------------------------- How it works */

export const StepList = styled.ol`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 32px;
  list-style: none;
  margin: 0;
  padding: 0;

  ${({ theme }) => theme.tablet} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 40px 32px;
  }
  ${({ theme }) => theme.mobile} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Step = styled.li`
  position: relative;
  padding-top: 28px;
  border-top: 1px solid ${({ theme }) => theme.color.lineStrong};

  &::before {
    content: "";
    position: absolute;
    top: -1px;
    left: 0;
    width: 48px;
    height: 2px;
    background: ${({ theme }) => theme.gradient};
  }
  span {
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 13px;
    color: ${({ theme }) => theme.color.faint};
  }
  h3 { margin: 20px 0 8px; font-size: 22px; }
  p { margin: 0; color: ${({ theme }) => theme.color.muted}; }
`;

/* ---------------------------------------------------------------- Control */

export const Split = styled(Container)`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 80px;
  align-items: center;
  isolation: isolate; /* keeps the ask card's glow above the section background */

  ${({ theme }) => theme.tablet} {
    grid-template-columns: minmax(0, 1fr);
    gap: 56px;
  }
`;

export const CheckList = styled.ul`
  display: grid;
  gap: 20px;
  list-style: none;
  margin: 40px 0 0;
  padding: 0;

  li {
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr);
    gap: 14px;
  }
  svg { width: 22px; height: 22px; margin-top: 2px; color: #7dd3fc; }
  strong { color: #fff; font-weight: 500; }
`;

export const AskCard = styled.div`
  position: relative;
  padding: 28px;
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.nightSoft};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.nightLine};

  &::before {
    content: "";
    position: absolute;
    inset: -1px;
    z-index: -1;
    border-radius: inherit;
    background: ${({ theme }) => theme.gradient};
    filter: blur(48px);
    opacity: 0.35;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 24px;
    font-size: 14px;
  }
  header strong { color: #fff; font-weight: 500; }
`;

export const AskTitle = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 12px;
`;

export const Quote = styled.div<{ $ai?: boolean }>`
  padding: 16px;
  border-radius: 16px;
  margin-bottom: 12px;
  background: ${({ $ai }) => ($ai ? "rgba(37, 99, 235, 0.14)" : "rgba(255, 255, 255, 0.05)")};

  small {
    display: block;
    margin-bottom: 6px;
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 11px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.5);
  }
  p { margin: 0; color: #fff; }
`;

export const FakeButtons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 20px;

  span {
    padding: 8px 16px;
    border-radius: ${({ theme }) => theme.radius.pill};
    font-size: 14px;
    color: #fff;
    box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.nightLine};
  }
  span:first-child { background: #fff; color: ${({ theme }) => theme.color.ink}; box-shadow: none; }
`;

/* -------------------------------------------------------------------- FAQ */

export const FaqGrid = styled(Container)`
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  gap: 80px;

  ${({ theme }) => theme.tablet} {
    grid-template-columns: minmax(0, 1fr);
    gap: 40px;
  }
`;

export const FaqList = styled.div`
  border-top: 1px solid ${({ theme }) => theme.color.lineStrong};

  details { border-bottom: 1px solid ${({ theme }) => theme.color.lineStrong}; }
  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    padding: 24px 0;
    font-size: 19px;
    font-weight: 500;
    color: ${({ theme }) => theme.color.ink};
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker { display: none; }
  summary svg {
    flex: none;
    width: 20px;
    height: 20px;
    color: ${({ theme }) => theme.color.muted};
    transition: transform 0.25s ease;
  }
  details[open] summary svg { transform: rotate(45deg); }
  details p {
    margin: -8px 0 24px;
    max-width: 640px;
    color: ${({ theme }) => theme.color.muted};
  }
`;

/* ---------------------------------------------------------------- Closing */

export const ClosingSection = styled.section`
  padding: 0 0 128px;

  ${({ theme }) => theme.mobile} {
    padding-bottom: 72px;
  }
`;

export const ClosingPanel = styled.div`
  position: relative;
  overflow: hidden;
  padding: 112px 32px;
  border-radius: ${({ theme }) => theme.radius.lg};
  background:
    radial-gradient(60% 90% at 15% 110%, rgba(37, 99, 235, 0.55), transparent 60%),
    radial-gradient(50% 80% at 85% -10%, rgba(124, 58, 237, 0.45), transparent 60%),
    radial-gradient(40% 60% at 70% 120%, rgba(14, 165, 164, 0.35), transparent 60%),
    ${({ theme }) => theme.color.night};
  text-align: center;
  color: rgba(255, 255, 255, 0.72);

  h2 {
    margin: 0 auto 16px;
    max-width: 760px;
    font-size: clamp(36px, 5.4vw, 64px);
    letter-spacing: -0.04em;
    color: #fff;
  }
  p { margin: 0 auto 40px; max-width: 520px; font-size: 18px; }

  ${({ theme }) => theme.mobile} {
    padding: 72px 20px;
    border-radius: ${({ theme }) => theme.radius.md};
  }
`;
