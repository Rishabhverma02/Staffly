import { useEffect, useState } from "react";

/** The id of the section being read: the first of `ids` showing near the top of the screen. */
export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  const key = ids.join(" "); // re-run only when the list of sections changes

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const list = key.split(" ");
    const showing = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) showing.set(e.target.id, e.isIntersecting);
        const first = list.find((id) => showing.get(id));
        if (first) setActive(first);
      },
      // A band from just under the header to 40% down the screen.
      { rootMargin: "-80px 0px -60% 0px" },
    );
    for (const id of list) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [key]);

  return active;
}
