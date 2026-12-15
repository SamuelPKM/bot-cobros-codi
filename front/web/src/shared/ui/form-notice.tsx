/** Confirmación de que algo se guardó; el lector de pantalla la anuncia. */
export function FormNotice({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="status" className="rounded-xl bg-pine-soft px-3.5 py-2.5 text-sm text-pine ring-1 ring-pine/15">
      {message}
    </p>
  );
}
