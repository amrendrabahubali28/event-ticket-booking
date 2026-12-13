import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../src/components/ui/Button';
import { AlertBanner } from '../src/components/ui/AlertBanner';

describe('Button', () => {
  it('renders button text and handles click', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(<Button onClick={handleClick}>Get Ticket</Button>);
    const button = screen.getByRole('button', { name: 'Get Ticket' });
    await user.click(button);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('disables button and sets aria-busy when loading', () => {
    render(
      <Button isLoading loadingText="Signing in...">
        Login
      </Button>,
    );

    const button = screen.getByRole('button', { name: /signing in/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });
});

describe('AlertBanner', () => {
  it('renders error alert with assertive live region', () => {
    render(<AlertBanner type="error" message="Invalid credentials" />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Invalid credentials');
  });

  it('renders success status with dismiss callback', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(
      <AlertBanner
        type="success"
        message="Account created successfully"
        onDismiss={onDismiss}
      />,
    );

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Account created successfully');

    const dismissButton = screen.getByRole('button', { name: /dismiss notification/i });
    await user.click(dismissButton);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
