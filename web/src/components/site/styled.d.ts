import "styled-components";
import type { Theme } from "@/components/site/theme";

// Lets components read theme values with type checking.
declare module "styled-components" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface DefaultTheme extends Theme {}
}
