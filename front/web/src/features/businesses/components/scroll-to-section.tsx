'use client';

import { useEffect } from 'react';

/**
 * La sección llega por streaming, así que el navegador no encuentra el ancla al navegar.
 * Al montarse, si la dirección trae su #, baja a la sección y enfoca el título.
 */
export function ScrollToSection({
  sectionId,
  headingId,
}: {
  sectionId: string;
  headingId: string;
}) {
  useEffect(() => {
    if (window.location.hash !== `#${sectionId}`) return;
    document.getElementById(sectionId)?.scrollIntoView({ block: 'start' });
    document.getElementById(headingId)?.focus({ preventScroll: true });
  }, [sectionId, headingId]);
  return null;
}
