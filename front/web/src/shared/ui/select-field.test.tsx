import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SelectField } from './select-field';

const options = [
  { value: '', label: 'Elige' },
  { value: '601', label: 'General de Ley' },
  { value: '612', label: 'Personas Físicas' },
];

describe('SelectField', () => {
  it('muestra el valor inicial', () => {
    render(<SelectField label="Régimen" name="r" options={options} defaultValue="612" />);
    expect(screen.getByLabelText('Régimen')).toHaveValue('612');
  });

  // React resetea el formulario después de una Server Action: el select debe volver a su
  // valor guardado, no a la primera opción.
  it('al resetear el formulario conserva el valor inicial', () => {
    const { container } = render(
      <form>
        <SelectField label="Régimen" name="r" options={options} defaultValue="612" />
      </form>,
    );
    container.querySelector('form')!.reset();
    expect(screen.getByLabelText('Régimen')).toHaveValue('612');
  });

  it('si cambia el valor inicial (se guardó otro), el reset usa el nuevo', () => {
    const { container, rerender } = render(
      <form>
        <SelectField label="Régimen" name="r" options={options} defaultValue="601" />
      </form>,
    );
    rerender(
      <form>
        <SelectField label="Régimen" name="r" options={options} defaultValue="612" />
      </form>,
    );
    container.querySelector('form')!.reset();
    expect(screen.getByLabelText('Régimen')).toHaveValue('612');
  });
});
