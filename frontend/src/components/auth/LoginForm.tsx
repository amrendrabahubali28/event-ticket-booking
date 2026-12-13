import { useState, type FormEvent } from 'react';
import { loginUser, type AuthResponse } from '../../services/authService';
import { validateEmail, validateLoginPassword } from '../../utils/validation';
import { AlertBanner } from '../ui/AlertBanner';
import { Button } from '../ui/Button';
import { FormField } from '../ui/FormField';

export interface LoginFormProps {
  onSuccess?: (response: AuthResponse) => void;
  onSwitchToSignup?: () => void;
}

interface LoginErrors {
  email?: string;
  password?: string;
}

/**
 * Login form accepting email and password, posting to POST /api/auth/login.
 */
export function LoginForm({ onSuccess, onSwitchToSignup }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    setSuccessMessage(null);

    const emailError = validateEmail(email);
    const passwordError = validateLoginPassword(password);

    if (emailError || passwordError) {
      setErrors({ email: emailError, password: passwordError });
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const response = await loginUser({
        email: email.trim(),
        password,
      });
      setSuccessMessage('Welcome back! You are now signed in.');
      onSuccess?.(response);
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : 'Unable to sign in. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      aria-label="Login form"
      noValidate
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-white">Welcome Back</h2>
        <p className="text-sm text-indigo-200">
          Sign in to manage your tickets and upcoming shows.
        </p>
      </div>

      {serverError && (
        <AlertBanner
          type="error"
          message={serverError}
          onDismiss={() => setServerError(null)}
        />
      )}

      {successMessage && (
        <AlertBanner
          type="success"
          message={successMessage}
          onDismiss={() => setSuccessMessage(null)}
        />
      )}

      <FormField
        id="login-email"
        name="email"
        label="Email"
        type="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
        }}
        placeholder="you@example.com"
        autoComplete="email"
        required
        disabled={isSubmitting}
        error={errors.email}
      />

      <FormField
        id="login-password"
        name="password"
        label="Password"
        type="password"
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
        }}
        placeholder="Enter your password"
        autoComplete="current-password"
        required
        disabled={isSubmitting}
        error={errors.password}
      />

      <div className="pt-2">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isLoading={isSubmitting}
          loadingText="Signing in..."
        >
          Login
        </Button>
      </div>

      {onSwitchToSignup && (
        <p className="pt-1 text-center text-sm text-indigo-200">
          Don&apos;t have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToSignup}
            className="font-semibold text-[#FF7AB8] underline-offset-4 transition hover:text-white hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5167E] rounded"
          >
            Create an account
          </button>
        </p>
      )}
    </form>
  );
}
