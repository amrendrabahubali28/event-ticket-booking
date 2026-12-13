import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import { loginUser, registerUser } from '../src/services/authService';
import { getApiBaseUrl } from '../src/config/env';

vi.mock('axios', () => ({
  default: {
    post: vi.fn(),
    isAxiosError: (err: unknown): err is { isAxiosError: boolean; response?: { data?: unknown } } =>
      Boolean(err && typeof err === 'object' && 'isAxiosError' in err),
  },
}));

describe('env config & authService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('reads API_BASE_URL and strips trailing slashes', () => {
    vi.stubEnv('API_BASE_URL', 'http://localhost:4000/');
    expect(getApiBaseUrl()).toBe('http://localhost:4000');

    vi.stubEnv('API_BASE_URL', 'https://api.eventick.io///');
    expect(getApiBaseUrl()).toBe('https://api.eventick.io');
  });

  it('sends POST request to /api/auth/login using API_BASE_URL', async () => {
    vi.stubEnv('API_BASE_URL', 'http://localhost:4000/');
    const mockResponse = {
      data: {
        token: 'jwt-token-123',
        user: { id: '1', name: 'Alice', email: 'alice@example.com', role: 'USER' },
      },
    };
    vi.mocked(axios.post).mockResolvedValueOnce(mockResponse);

    const result = await loginUser({
      email: 'alice@example.com',
      password: 'StrongPassword1!',
    });

    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(axios.post).toHaveBeenCalledWith(
      'http://localhost:4000/api/auth/login',
      {
        email: 'alice@example.com',
        password: 'StrongPassword1!',
      },
      expect.objectContaining({
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    expect(result).toEqual(mockResponse.data);
  });

  it('sends POST request to /api/auth/register using API_BASE_URL', async () => {
    vi.stubEnv('API_BASE_URL', 'http://localhost:4000/');
    const mockResponse = {
      data: {
        user: { id: '1', name: 'Alice', email: 'alice@example.com', role: 'USER' },
      },
    };
    vi.mocked(axios.post).mockResolvedValueOnce(mockResponse);

    const result = await registerUser({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'StrongPassword1!',
    });

    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(axios.post).toHaveBeenCalledWith(
      'http://localhost:4000/api/auth/register',
      {
        name: 'Alice',
        email: 'alice@example.com',
        password: 'StrongPassword1!',
      },
      expect.objectContaining({
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    expect(result).toEqual(mockResponse.data);
  });

  it('extracts API error message from failed Axios requests', async () => {
    vi.stubEnv('API_BASE_URL', 'http://localhost:4000');
    vi.mocked(axios.post).mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        data: { message: 'Invalid email or password' },
      },
    });

    await expect(
      loginUser({ email: 'alice@example.com', password: 'wrong' }),
    ).rejects.toThrow('Invalid email or password');
  });
});
