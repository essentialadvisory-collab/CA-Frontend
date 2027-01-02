import { useEffect } from 'react';

/** Start a public page at the top, unless the link points at a section (#hash). */
export function useScrollTop(key) {
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [key]);
}
