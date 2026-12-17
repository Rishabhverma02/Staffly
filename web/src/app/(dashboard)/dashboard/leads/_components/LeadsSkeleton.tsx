import { ColumnBlock, ColumnBlocks, ToolbarBlock } from "./LeadsView.styled";

export function LeadsSkeleton() {
  return (
    <div role="status" aria-label="Loading leads">
      <ToolbarBlock />
      <ColumnBlocks>
        {Array.from({ length: 5 }, (_, i) => (
          <ColumnBlock key={i} />
        ))}
      </ColumnBlocks>
    </div>
  );
}
