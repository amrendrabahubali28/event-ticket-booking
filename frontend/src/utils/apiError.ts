import axios from 'axios';

/**
 * Extracts a user-friendly error message from an Axios error or generic Error.
 */
export function extractApiErrorMessage(error: unknown, fallbackMessage: string): string {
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
