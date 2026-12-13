import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Navbar } from '../src/components/layout/Navbar';

describe('Navbar', () => {
  it('renders semantic header with Eventora brand and no top-right signup or login button', () => {
    render(<Navbar />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByText('Eventora')).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: /sign up/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /login/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /schedule/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /speakers/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /ticket/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /contact/i })).not.toBeInTheDocument();
  });

  it('renders user greeting and logout button when authenticated', async () => {
    const user = userEvent.setup();
    const onLogout = vi.fn();

    render(
      <Navbar
        user={{ id: 'u1', name: 'Alice Johnson', email: 'alice@example.com' }}
        onLogout={onLogout}
      />,
    );

    expect(
      screen.getByRole('navigation', { name: /account navigation/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/hi, alice johnson/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /logout/i }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
