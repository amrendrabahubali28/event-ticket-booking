import type { AuthUser } from '../../services/authService';
import { Button } from '../ui/Button';

export interface NavbarProps {
  user?: AuthUser | null;
  onLogout?: () => void;
}

/**
 * Minimal Eventora header bar with brand mark and authenticated session controls.
 */
export function Navbar({ user, onLogout }: NavbarProps) {
  return (
    <header className="relative z-20 mx-auto w-full max-w-5xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-4">
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 rounded-lg px-1 py-0.5 text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        >
          <span
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 backdrop-blur-sm"
            aria-hidden="true"
          >
            <svg
              className="h-5 w-5 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
              <path d="M13 5v2" />
              <path d="M13 17v2" />
              <path d="M13 11v2" />
            </svg>
          </span>
          <span className="text-xl font-extrabold tracking-tight sm:text-2xl">
            Eventora
          </span>
        </a>

        {user && (
          <nav aria-label="Account navigation" className="flex items-center gap-3">
            <span className="hidden text-sm font-medium text-white/90 sm:inline">
              Hi, {user.name}
            </span>
            <Button variant="outline" size="sm" onClick={onLogout}>
              Logout
            </Button>
          </nav>
        )}
      </div>
    </header>
  );
}
