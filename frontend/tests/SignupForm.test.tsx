import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SignupForm } from '../src/components/auth/SignupForm';
import * as authService from '../src/services/authService';

vi.mock('../src/services/authService', () => ({
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}));

describe('SignupForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders name, email, and password inputs with accessible labels', () => {
    render(<SignupForm />);

    expect(screen.getByRole('form', { name: /sign up form/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText(/^password$/i)).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  it('validates missing name, invalid email, and weak password before submitting', async () => {
    const user = userEvent.setup();
    render(<SignupForm />);

    await user.click(screen.getByRole('button', { name: /create account/i }));

    const alerts = screen.getAllByRole('alert');
    expect(alerts.length).toBeGreaterThanOrEqual(3);
    expect(screen.getByLabelText(/full name/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/^password$/i)).toHaveAttribute('aria-invalid', 'true');
    expect(authService.registerUser).not.toHaveBeenCalled();
  });

  it('rejects weak password with accessible error message', async () => {
    const user = userEvent.setup();
    render(<SignupForm />);

    await user.type(screen.getByLabelText(/full name/i), 'Alice Johnson');
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'weak');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/at least 8 characters/i);
    expect(authService.registerUser).not.toHaveBeenCalled();
  });

  it('submits name, email, and password and calls onSuccess', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    let resolveRegister: (value: authService.AuthResponse) => void = () => {};
    vi.mocked(authService.registerUser).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRegister = resolve;
        }),
    );

    render(<SignupForm onSuccess={onSuccess} />);

    await user.type(screen.getByLabelText(/full name/i), 'Alice Johnson');
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPassword1!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    const busyButton = screen.getByRole('button', { name: /creating account/i });
    expect(busyButton).toBeDisabled();
    expect(busyButton).toHaveAttribute('aria-busy', 'true');

    expect(authService.registerUser).toHaveBeenCalledWith({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'StrongPassword1!',
    });

    const response: authService.AuthResponse = {
      user: { id: 'u1', name: 'Alice Johnson', email: 'alice@example.com', role: 'USER' },
    };
    resolveRegister(response);

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(response);
    });
    expect(screen.getByRole('status')).toHaveTextContent(/account created/i);
  });

  it('displays server error message when registration fails', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.registerUser).mockRejectedValueOnce(
      new Error('Email already registered'),
    );

    render(<SignupForm />);

    await user.type(screen.getByLabelText(/full name/i), 'Alice Johnson');
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPassword1!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Email already registered');
    });
  });

  it('calls onSwitchToLogin when switch button is clicked', async () => {
    const user = userEvent.setup();
    const onSwitch = vi.fn();
    render(<SignupForm onSwitchToLogin={onSwitch} />);

    await user.click(screen.getByRole('button', { name: /login instead/i }));
    expect(onSwitch).toHaveBeenCalledTimes(1);
  });
});
