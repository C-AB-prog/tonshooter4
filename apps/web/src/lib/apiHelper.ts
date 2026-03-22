import { apiFetch } from './api';
import { useSession } from '../store/useSession';

// Helper to call API with initData from store
export function useApi() {
  const { initData } = useSession();

  return {
    call: async <T,>(path: string, opts?: { body?: any; method?: string }) => {
      return apiFetch<T>(path, { ...opts, initData });
    },
  };
}

// Direct API calls (for use outside components)
export const api = {
  call: async <T,>(path: string, opts?: { body?: any; method?: string; initData?: string }) => {
    return apiFetch<T>(path, opts);
  },
};
