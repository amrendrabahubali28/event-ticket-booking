import { useRef, useState, type KeyboardEvent } from 'react';
import { LoginForm } from '../components/auth/LoginForm';
import { SignupForm } from '../components/auth/SignupForm';
import { Navbar } from '../components/layout/Navbar';
import { Button } from '../components/ui/Button';
import type { AuthResponse, AuthUser } from '../services/authService';
import { clearAuthSession, saveAuthSession } from '../utils/jwt';

type AuthMode = 'login' | 'signup';

export interface HomePageProps {
  onAuthenticated?: (response: AuthResponse) => void;
}

/**
 * Simple, centered login/signup home page styled for Eventora.
 */
export function HomePage({ onAuthenticated }: HomePageProps) {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [authenticatedUser, setAuthenticatedUser] = useState<AuthUser | null>(null);

  const loginTabRef = useRef<HTMLButtonElement>(null);
  const signupTabRef = useRef<HTMLButtonElement>(null);

  const handleAuthSuccess = (response: AuthResponse) => {
    const token = response.token ?? response.accessToken;
    const resolvedUser: AuthUser = response.user ?? {
      id: 'session-user',
      name: 'Eventora Member',
      email: '',
    };

    if (token) {
      saveAuthSession(token, resolvedUser);
    }

    setAuthenticatedUser(resolvedUser);
    onAuthenticated?.(response);
  };

  const handleLogout = () => {
    clearAuthSession();
    setAuthenticatedUser(null);
    setAuthMode('login');
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const nextMode: AuthMode = authMode === 'login' ? 'signup' : 'login';
      setAuthMode(nextMode);
      if (nextMode === 'login') {
        loginTabRef.current?.focus();
      } else {
        signupTabRef.current?.focus();
      }
    } else if (event.key === 'Home') {
      event.preventDefault();
      setAuthMode('login');
      loginTabRef.current?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      setAuthMode('signup');
      signupTabRef.current?.focus();
    }
  };

  return (
    <div
      id="top"
      className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-[#ED4690] via-[#A229B8] to-[#5522CC] text-white"
    >
      {/* Subtle stage lighting accents */}
      <div
        className="pointer-events-none absolute -left-24 top-12 h-80 w-80 rounded-full bg-[#FF7AB8]/30 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-8 h-96 w-96 rounded-full bg-[#242565]/45 blur-3xl"
        aria-hidden="true"
      />

      <Navbar user={authenticatedUser} onLogout={handleLogout} />

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Discover Events. Book Tickets. Create Memories.
          </h1>
          <p className="mt-2 text-sm text-white/85 sm:text-base">
            Sign in or create an Eventora account to get started.
          </p>
        </div>

        <section
          id="auth-portal"
          aria-label="Account access"
          className="rounded-3xl border border-white/15 bg-[#242565] p-6 text-white shadow-2xl shadow-[#161745]/60 sm:p-8"
        >
          {authenticatedUser ? (
            <div className="space-y-5 py-4 text-center" role="status" aria-live="polite">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F5167E]/20 text-2xl font-bold text-[#FF7AB8]">
                {authenticatedUser.name.charAt(0).toUpperCase()}
              </div>
              <div className="space-y-1">
                <h2 className="text-2xl font-bold">
                  Welcome, {authenticatedUser.name}
                </h2>
                {authenticatedUser.email && (
                  <p className="text-sm text-indigo-200">{authenticatedUser.email}</p>
                )}
              </div>
              <p className="text-sm text-indigo-100/90">
                You are signed in and ready to explore upcoming live events.
              </p>
              <div className="pt-2">
                <Button variant="outline" fullWidth onClick={handleLogout}>
                  Logout
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mb-6 grid grid-cols-2 rounded-full bg-[#191A4B] p-1"
              >
                <button
                  ref={loginTabRef}
                  id="login-tab"
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'login'}
                  aria-controls="auth-tabpanel"
                  tabIndex={authMode === 'login' ? 0 : -1}
                  onClick={() => setAuthMode('login')}
                  onKeyDown={handleTabKeyDown}
                  className={`rounded-full py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5167E] ${
                    authMode === 'login'
                      ? 'bg-[#F5167E] text-white shadow-md shadow-[#F5167E]/30'
                      : 'text-indigo-200 hover:text-white'
                  }`}
                >
                  Login
                </button>

                <button
                  ref={signupTabRef}
                  id="signup-tab"
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signup'}
                  aria-controls="auth-tabpanel"
                  tabIndex={authMode === 'signup' ? 0 : -1}
                  onClick={() => setAuthMode('signup')}
                  onKeyDown={handleTabKeyDown}
                  className={`rounded-full py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5167E] ${
                    authMode === 'signup'
                      ? 'bg-[#F5167E] text-white shadow-md shadow-[#F5167E]/30'
                      : 'text-indigo-200 hover:text-white'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              <div
                id="auth-tabpanel"
                role="tabpanel"
                aria-labelledby={authMode === 'login' ? 'login-tab' : 'signup-tab'}
              >
                {authMode === 'login' ? (
                  <LoginForm
                    onSuccess={handleAuthSuccess}
                    onSwitchToSignup={() => setAuthMode('signup')}
                  />
                ) : (
                  <SignupForm
                    onSuccess={handleAuthSuccess}
                    onSwitchToLogin={() => setAuthMode('login')}
                  />
                )}
              </div>
            </>
          )}
        </section>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-white/75">
        <p>&copy; {new Date().getFullYear()} Eventora. All rights reserved.</p>
      </footer>
    </div>
  );
}
