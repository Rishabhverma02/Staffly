"use client";

import styled from "styled-components";

// A ratio line-height, so the status badge inside keeps its own smaller line.
export const Summary = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 24px;
  border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
  padding: 12px 20px;
  font-size: 14px;
  line-height: ${20 / 14};
`;

/** "Intent pricing": a muted label with its value. */
export const Figure = styled.span`
  color: ${({ theme }) => theme.app.color.muted};

  span {
    color: ${({ theme }) => theme.app.color.fg};
  }
`;

export const Exchange = styled.dl`
  margin: 0;
  display: grid;
  gap: 12px;
  border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
  padding: 16px 20px;
  font-size: 14px;
  line-height: 20px;

  ${({ theme }) => theme.app.md} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  dt {
    font-size: 12px;
    line-height: 16px;
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

export const Said = styled.dd<{ $missing?: boolean }>`
  margin: 4px 0 0;
  white-space: pre-wrap;
  ${({ $missing, theme }) => $missing && `color: ${theme.app.color.muted}; font-style: italic;`}
`;

export const RunError = styled.p`
  margin: 0;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => theme.app.color.criticalSoft};
  padding: 12px 20px;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.criticalText};

  svg {
    margin-top: 2px;
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }
`;

export const Steps = styled.ol`
  margin: 0;
  padding: 0;
  list-style: none;

  & > li + li {
    border-top: 1px solid ${({ theme }) => theme.app.color.border};
  }
`;

export const Step = styled.li`
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  align-items: center;
  gap: 8px;
  padding: 10px 20px;

  ${({ theme }) => theme.app.md} {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
`;

export const StepInfo = styled.div`
  display: flex;
  min-width: 0;
  align-items: flex-start;
  gap: 8px;

  & > div {
    min-width: 0;
  }
  p {
    margin: 0;
  }
`;

export const StepIcon = styled.span<{ $blocked: boolean }>`
  display: flex;
  flex-shrink: 0;
  margin-top: 2px;
  color: ${({ $blocked, theme }) => ($blocked ? theme.app.color.warning : theme.app.color.muted)};

  svg {
    width: 16px;
    height: 16px;
  }
`;

// A ratio, not 20px, so the 13px step name gets a matching smaller line (as Tailwind's text-sm did).
export const StepName = styled.p`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  line-height: ${20 / 14};

  code {
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 13px;
  }
`;

export const StepDetail = styled.p`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Timing = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

export const Track = styled.div`
  position: relative;
  flex: 1;
  height: 8px;
  border-radius: ${({ theme }) => theme.app.radius.pill};
  background: ${({ theme }) => theme.app.color.subtle};
`;

// Positions come from the data and take many values, so they go in `style`, not a class each.
export const Bar = styled.div.attrs<{ $left: number; $width: number }>(({ $left, $width }) => ({
  style: { left: `${$left}%`, width: `${$width}%` },
}))`
  position: absolute;
  height: 8px;
  border-radius: ${({ theme }) => theme.app.radius.pill};
  background: ${({ theme }) => theme.app.color.series1};
`;

export const Duration = styled.span<{ $width: number; $muted?: boolean }>`
  width: ${({ $width }) => $width}px;
  text-align: right;
  font-size: 12px;
  line-height: 16px;
  ${({ $muted, theme }) => $muted && `color: ${theme.app.color.muted};`}
`;
