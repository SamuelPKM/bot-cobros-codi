import { useId, type SelectHTMLAttributes } from 'react';

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  error?: string;
}

/** Lista desplegable con etiqueta y error accesibles. */
export function SelectField({ label, options, error, id, ...select }: SelectFieldProps) {
  const generated = useId();
  const selectId = id ?? generated;
  const errorId = `${selectId}-error`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={selectId} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <select
        // React resetea el formulario tras una Server Action y el select vuelve a la opción
        // con la que se montó: al cambiar el valor guardado, se vuelve a montar con el nuevo.
        key={String(select.defaultValue ?? '')}
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-11 rounded-xl border bg-card px-3 py-2.5 text-ink outline-none transition focus:border-pine focus:ring-3 focus:ring-pine/20 ${error ? 'border-expired' : 'border-line hover:border-ink/30'}`}
        {...select}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className="text-sm text-expired">
          {error}
        </p>
      )}
    </div>
  );
}
