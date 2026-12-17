import { ChartSkeleton, TileSkeleton } from "./NumbersSkeleton.styled";
import { ChartsRow, KeyNumbersGrid } from "./shared.styled";

/** Placeholder in the shape of OverviewNumbers while the numbers load. */
export function NumbersSkeleton() {
  return (
    <div role="status" aria-label="Loading overview">
      <KeyNumbersGrid as="div">
        {Array.from({ length: 4 }, (_, i) => (
          <TileSkeleton key={i} />
        ))}
      </KeyNumbersGrid>
      <ChartsRow as="div">
        <ChartSkeleton />
        <ChartSkeleton />
      </ChartsRow>
    </div>
  );
}
