"use client";

import { useCallback, useRef, useState } from "react";

/**
 * The width of an element, kept up to date as it resizes.
 * Pass `ref` to the element; `width` is 0 until it has been measured.
 */
export function useElementWidth<T extends HTMLElement>() {
  const [width, setWidth] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);

  // A callback ref, so it also works when the element mounts later.
  const ref = useCallback((node: T | null) => {
    observer.current?.disconnect();
    if (!node) return;
    observer.current = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.current.observe(node);
  }, []);

  return { ref, width };
}
