/** A change to show under a number, e.g. "+6 pts vs last month". */
export interface Delta {
  text: string; // already formatted, e.g. "+6 pts"
  direction: "up" | "down";
  good: boolean; // whether this movement is good for the business
  label: string; // e.g. "vs last month"
}
