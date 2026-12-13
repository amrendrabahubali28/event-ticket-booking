import { useState, type FormEvent } from 'react';
import { registerUser, type AuthResponse } from '../../services/authService';
import {
  validateEmail,
  validateName,
  validateSignupPassword,
} from '../../utils/validation';
import { AlertBanner } from '../ui/AlertBanner';
import { Button } from '../ui/Button';
import { FormField } from '../ui/FormField';

export interface SignupFormProps {
  onSuccess?: (response: AuthResponse) => void;
  onSwitchToLogin?: () => void;
}

interface SignupErrors {
  name?: string;
  email?: string;
  password?: string;
}

/**
 * Signup form accepting name, email, and password, posting to POST /api/auth/register.
 */
export function SignupForm({ onSuccess, onSwitchToLogin }: SignupFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<SignupErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    setSuccessMessage(null);

    const nameError = validateName(name);
    const emailError = validateEmail(email);
    const passwordError = validateSignupPassword(password);

    if (nameError || emailError || passwordError) {
      setErrors({
        name: nameError,
        email: emailError,
        password: passwordError,
      });
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const response = await registerUser({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      setSuccessMessage('Account created! Welcome to Eventora.');
      onSuccess?.(response);
    } catch (error) {
      setServerError(
        error instanceof Error
          ? error.message
          : 'Unable to create your account. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      aria-label="Sign up form"
      noValidate
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-white">Create Your Account</h2>
        <p className="text-sm text-indigo-200">
          Join Eventora to book concerts, festivals, and live shows.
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
        id="signup-name"
        name="name"
        label="Full Name"
        type="text"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
        }}
        placeholder="Alice Johnson"
        autoComplete="name"
        required
        disabled={isSubmitting}
        error={errors.name}
      />

      <FormField
        id="signup-email"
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
        id="signup-password"
        name="password"
        label="Password"
        type="password"
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
        }}
        placeholder="Create a strong password"
        autoComplete="new-password"
        required
        disabled={isSubmitting}
        hint="At least 8 characters with uppercase, lowercase, number, and symbol."
        error={errors.password}
      />

      <div className="pt-2">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isLoading={isSubmitting}
          loadingText="Creating account..."
        >
          Create Account
        </Button>
      </div>

      {onSwitchToLogin && (
        <p className="pt-1 text-center text-sm text-indigo-200">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="font-semibold text-[#FF7AB8] underline-offset-4 transition hover:text-white hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5167E] rounded"
          >
            Login instead
          </button>
        </p>
      )}
    </form>
  );
}
