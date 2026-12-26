import { useCallback, useRef, useState } from 'react';

/** True when the account has neither a GSTIN nor a GST exemption on file. */
export function needsGstDecision(user) {
  return Boolean(user) && !user.gst_number && !user.gst_exempt;
}

/** Where each answer in the GST pop-up leads: the Tax Information section of Settings. */
export const GST_LINKS = {
  update: '/settings?tax=update#tax-info',
  exempt: '/settings?tax=exempt#tax-info',
};

/**
 * After a profile save, call ask(updatedUser). It opens the GST pop-up once per
 * page visit if the account still has no GSTIN and no exemption, and returns
 * whether it did.
 */
export function useGstPrompt() {
  const [open, setOpen] = useState(false);
  const shown = useRef(false);

  const ask = useCallback((user) => {
    if (shown.current || !needsGstDecision(user)) return false;
    shown.current = true;
    setOpen(true);
    return true;
  }, []);

  const close = useCallback(() => setOpen(false), []);

  return { open, ask, close };
}
