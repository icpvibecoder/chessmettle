import { useEffect, useState } from "react";

function matchesBreakpoint(breakpoint: number): boolean {
  if (typeof window === "undefined") return false;
  return window.innerWidth < breakpoint;
}

export function useIsMobile(breakpoint = 768): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    matchesBreakpoint(breakpoint),
  );

  useEffect(() => {
    const query = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [breakpoint]);

  return isMobile;
}
