import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm } from '../src/components/auth/LoginForm';
import * as authService from '../src/services/authService';

vi.mock('../src/services/authService', () => ({
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}));

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders email and password inputs with accessible labels and submit button', () => {
    render(<LoginForm />);

    expect(screen.getByRole('form', { name: /login form/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText(/^password$/i)).toHaveAttribute('type', 'password');
    expect(screen.queryByLabelText(/name/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument();
  });

  it('validates email and password before submitting', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole('button', { name: /login/i }));

    const alerts = screen.getAllByRole('alert');
    expect(alerts.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/^password$/i)).toHaveAttribute('aria-invalid', 'true');
    expect(authService.loginUser).not.toHaveBeenCalled();
  });

  it('shows validation error for invalid email format', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'invalid-email');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1!');
    await user.click(screen.getByRole('button', { name: /login/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);
    expect(authService.loginUser).not.toHaveBeenCalled();
  });

  it('submits valid credentials, shows loading state, and invokes onSuccess', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    let resolveLogin: (value: authService.AuthResponse) => void = () => {};
    vi.mocked(authService.loginUser).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        }),
    );

    render(<LoginForm onSuccess={onSuccess} />);

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPassword1!');
    await user.click(screen.getByRole('button', { name: /login/i }));

    const busyButton = screen.getByRole('button', { name: /signing in/i });
    expect(busyButton).toBeDisabled();
    expect(busyButton).toHaveAttribute('aria-busy', 'true');

    expect(authService.loginUser).toHaveBeenCalledWith({
      email: 'alice@example.com',
      password: 'StrongPassword1!',
    });

    const authResponse: authService.AuthResponse = {
      token: 'jwt-token',
      user: { id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'USER' },
    };
    resolveLogin(authResponse);

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(authResponse);
    });
    expect(screen.getByRole('status')).toHaveTextContent(/welcome back/i);
  });

  it('displays server error message when login fails', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.loginUser).mockRejectedValueOnce(new Error('Invalid credentials'));

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass1!');
    await user.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid credentials');
    });
  });

  it('calls onSwitchToSignup when switch button is clicked', async () => {
    const user = userEvent.setup();
    const onSwitch = vi.fn();
    render(<LoginForm onSwitchToSignup={onSwitch} />);

    await user.click(screen.getByRole('button', { name: /create an account/i }));
    expect(onSwitch).toHaveBeenCalledTimes(1);
  });
});
