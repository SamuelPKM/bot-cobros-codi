'use client';

import { useId, useState, type InputHTMLAttributes } from 'react';
import { EyeIcon, EyeOffIcon } from './icons';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  /** Mensaje de error del campo; lo anuncia el lector de pantalla. */
  error?: string;
}

/**
 * Campo de texto con etiqueta y error accesibles. Si es de contraseña, trae un botón con
 * un ojo para ver u ocultar lo que se escribió.
 */
export function TextField({ label, error, id, className, type, ...input }: TextFieldProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const errorId = `${inputId}-error`;
  const isPassword = type === 'password';
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`min-h-11 w-full rounded-xl border bg-card px-3.5 py-2.5 text-ink outline-none transition placeholder:text-muted/70 focus:border-pine focus:ring-3 focus:ring-pine/20 disabled:opacity-60 ${
            isPassword ? 'pr-12' : ''
          } ${error ? 'border-expired' : 'border-line hover:border-ink/30'} ${className ?? ''}`}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={visible}
            aria-controls={inputId}
            title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            disabled={input.disabled}
            className="absolute inset-y-0 right-1 my-auto grid size-9 place-items-center rounded-full text-muted transition hover:bg-band hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine disabled:opacity-50"
          >
            {visible ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-expired">
          {error}
        </p>
      )}
    </div>
  );
}
