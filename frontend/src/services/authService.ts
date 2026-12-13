import axios from 'axios';
import { getApiBaseUrl } from '../config/env';
import { extractApiErrorMessage } from '../utils/apiError';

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
