/**
 * Aviso que solo se ve en desarrollo cuando falta un dato de content.ts. En producción
 * la sección completa se oculta, así que la página nunca sale con datos a medias.
 */
export function PendingNote({ children }: { children: string }) {
  return (
    <p className="rounded-[14px] border-[1.5px] border-dashed border-lime bg-lime-soft p-5 text-ink">
      <b>Pendiente (solo se ve en desarrollo):</b> {children}
    </p>
  );
}
