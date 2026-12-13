import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormField } from '../src/components/ui/FormField';

describe('FormField', () => {
  it('renders label associated with input and accessibility attributes', () => {
    render(
      <FormField
        id="email-field"
        name="email"
        label="Email Address"
        type="email"
        value=""
        onChange={vi.fn()}
        required
        hint="Enter your account email"
      />,
    );

    const input = screen.getByLabelText(/email address/i);
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('id', 'email-field');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(input).toHaveAttribute('aria-describedby', 'email-field-hint');
    expect(screen.getByText('Enter your account email')).toBeInTheDocument();
  });

  it('displays error message with role="alert" and updates aria-invalid', () => {
    render(
      <FormField
        id="email-field"
        name="email"
        label="Email Address"
        type="email"
        value="bad"
        onChange={vi.fn()}
        error="Please enter a valid email address"
      />,
    );

    const input = screen.getByLabelText(/email address/i);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Please enter a valid email address');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'email-field-error');
  });

  it('toggles password visibility for password fields with accessible button', async () => {
    const user = userEvent.setup();
    render(
      <FormField
        id="password-field"
        name="password"
        label="Password"
        type="password"
        value="Secret123!"
        onChange={vi.fn()}
      />,
    );

    const input = screen.getByLabelText(/^password$/i);
    expect(input).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: /show password/i });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggleBtn);

    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /hide password/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
