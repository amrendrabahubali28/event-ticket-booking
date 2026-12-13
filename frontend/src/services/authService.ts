import axios from 'axios';
import { getApiBaseUrl } from '../config/env';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token?: string;
  accessToken?: string;
  user?: AuthUser;
  message?: string;
}

const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

function extractApiErrorMessage(error: unknown, fallbackMessage: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: unknown; error?: unknown; errors?: Array<{ message?: string }> }
      | undefined;

    if (typeof data?.message === 'string' && data.message.trim().length > 0) {
      return data.message;
    }
    if (typeof data?.error === 'string' && data.error.trim().length > 0) {
      return data.error;
    }
    if (Array.isArray(data?.errors) && typeof data.errors[0]?.message === 'string') {
      return data.errors[0].message;
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallbackMessage;
}

async function postAuth<TPayload>(
  path: string,
  payload: TPayload,
  fallbackError: string,
): Promise<AuthResponse> {
  const endpoint = `${getApiBaseUrl()}${path}`;
  try {
    const response = await axios.post<AuthResponse>(endpoint, payload, {
      headers: JSON_HEADERS,
    });
    return response.data;
  } catch (error) {
    throw new Error(extractApiErrorMessage(error, fallbackError), { cause: error });
  }
}

/**
 * Authenticates an existing user via POST /api/auth/login.
 */
export function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  return postAuth(
    '/api/auth/login',
    payload,
    'Unable to sign in. Please try again.',
  );
}

/**
 * Registers a new user account via POST /api/auth/register.
 */
export function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  return postAuth(
    '/api/auth/register',
    payload,
    'Unable to create your account. Please try again.',
  );
}
