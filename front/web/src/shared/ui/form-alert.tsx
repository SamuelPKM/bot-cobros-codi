/** Error general de un formulario; el lector de pantalla lo anuncia. */
export function FormAlert({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-expired/10 px-3.5 py-2.5 text-sm text-expired ring-1 ring-expired/20">
      {message}
    </p>
  );
}
