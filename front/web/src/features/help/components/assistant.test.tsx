import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { AssistantScript } from '../policies/assistant-script.policy';
import { Assistant } from './assistant';

const script: AssistantScript = {
  inicio: { says: ['¿Con qué te ayudo?'], options: [{ label: 'Push', next: 'push' }, { label: 'Otra cosa', mailbox: 'otro' }] },
  push: {
    says: ['Revisa el número.'],
    options: [{ label: 'Ver cobros', href: '/panel/cobros' }, { label: 'Volver al inicio', next: 'inicio' }],
  },
};

describe('Assistant', () => {
  it('responde con el siguiente paso y muestra lo que elegiste', async () => {
    render(<Assistant script={script} onMailbox={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Push' }));
    expect(screen.getByText('Push', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText('Revisa el número.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver cobros' })).toHaveAttribute('href', '/panel/cobros');
  });

  it('"otra cosa" abre el buzón con el tema', async () => {
    const onMailbox = vi.fn();
    render(<Assistant script={script} onMailbox={onMailbox} />);
    await userEvent.click(screen.getByRole('button', { name: 'Otra cosa' }));
    expect(onMailbox).toHaveBeenCalledWith('otro');
    expect(screen.getByText(/Te abrí el buzón/)).toBeInTheDocument();
  });
});
