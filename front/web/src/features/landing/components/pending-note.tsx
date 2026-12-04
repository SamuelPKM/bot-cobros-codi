/**
 * Aviso que solo se ve en desarrollo cuando falta un dato de content.ts. En producción
 * la sección completa se oculta, así que la página nunca sale con datos a medias.
 */
export function PendingNote({ children }: { children: string }) {
  return (
    <p style={{ border: '1.5px dashed #4d7c0f', background: '#eefad6', borderRadius: 14, padding: 20, color: '#0f241d' }}>
      <b>Pendiente (solo se ve en desarrollo):</b> {children}
    </p>
  );
}
