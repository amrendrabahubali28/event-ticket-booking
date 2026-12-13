import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HomePage } from '../src/pages/HomePage';
import * as authService from '../src/services/authService';

vi.mock('../src/services/authService', () => ({
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}));

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Eventora brand, tagline, and login/signup tabs without header auth buttons or extra sections', () => {
    render(<HomePage />);

    const header = screen.getByRole('banner');
    expect(header).toBeInTheDocument();
    expect(within(header).getByText('Eventora')).toBeInTheDocument();
    expect(within(header).queryByRole('button', { name: /sign up/i })).not.toBeInTheDocument();
    expect(within(header).queryByRole('button', { name: /login/i })).not.toBeInTheDocument();

    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /discover events\. book tickets\. create memories\./i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('tablist', { name: /authentication mode/i }),
    ).toBeInTheDocument();

    const loginTab = screen.getByRole('tab', { name: /^login$/i });
    const signupTab = screen.getByRole('tab', { name: /^sign up$/i });
    expect(loginTab).toHaveAttribute('aria-selected', 'true');
    expect(signupTab).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('form', { name: /login form/i })).toBeInTheDocument();

    expect(
      screen.queryByRole('heading', { name: /upcoming events/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /schedule/i })).not.toBeInTheDocument();
  });

  it('toggles between LoginForm and SignupForm via tabs and inline links', async () => {
    const user = userEvent.setup();
    render(<HomePage />);

    // Initially in Login mode
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/full name/i)).not.toBeInTheDocument();

    // Switch to Sign Up via tab
    await user.click(screen.getByRole('tab', { name: /^sign up$/i }));

    expect(screen.getByRole('tab', { name: /^sign up$/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('form', { name: /sign up form/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();

    // Switch back to Login via inline button
    await user.click(screen.getByRole('button', { name: /login instead/i }));
    expect(screen.getByRole('form', { name: /login form/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/full name/i)).not.toBeInTheDocument();
  });

  it('supports keyboard arrow, Home, and End navigation between tabs', async () => {
    const user = userEvent.setup();
    render(<HomePage />);

    const loginTab = screen.getByRole('tab', { name: /^login$/i });
    const signupTab = screen.getByRole('tab', { name: /^sign up$/i });

    loginTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(signupTab).toHaveFocus();
    expect(signupTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('form', { name: /sign up form/i })).toBeInTheDocument();

    await user.keyboard('{ArrowLeft}');
    expect(loginTab).toHaveFocus();
    expect(loginTab).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{End}');
    expect(signupTab).toHaveFocus();
    expect(signupTab).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{Home}');
    expect(loginTab).toHaveFocus();
    expect(loginTab).toHaveAttribute('aria-selected', 'true');
  });

  it('shows authenticated welcome state after login and allows logout', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.loginUser).mockResolvedValueOnce({
      token: 'jwt-123',
      user: { id: 'u1', name: 'Alice Johnson', email: 'alice@example.com', role: 'USER' },
    });

    render(<HomePage />);

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPassword1!');
    await user.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /welcome, alice johnson/i }),
      ).toBeInTheDocument();
    });

    const logoutButtons = screen.getAllByRole('button', { name: /logout/i });
    await user.click(logoutButtons[0]);

    expect(screen.getByRole('form', { name: /login form/i })).toBeInTheDocument();
  });

  it('shows authenticated welcome state after successful signup', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.registerUser).mockResolvedValueOnce({
      user: { id: 'u2', name: 'Bob Smith', email: 'bob@example.com', role: 'USER' },
    });

    render(<HomePage />);

    await user.click(screen.getByRole('tab', { name: /^sign up$/i }));
    await user.type(screen.getByLabelText(/full name/i), 'Bob Smith');
    await user.type(screen.getByLabelText(/email/i), 'bob@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPassword1!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /welcome, bob smith/i }),
      ).toBeInTheDocument();
    });
  });
});
