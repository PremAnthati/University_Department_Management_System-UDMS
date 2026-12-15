import { useEffect, useState } from 'react';

export function usePortalData<T>(read: () => Promise<T>, errorMessage: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let fetching = false;

    async function refresh() {
      if (fetching) return;
      fetching = true;
      try {
        const result = await read();
        if (active) {
          setData(result);
          setError('');
        }
      } catch (err: any) {
        if (active) setError(err.response?.data?.error || errorMessage);
      } finally {
        fetching = false;
        if (active) setLoading(false);
      }
    }

    function refreshIfVisible() {
      if (document.visibilityState !== 'hidden') void refresh();
    }

    void refresh();
    const timer = window.setInterval(refreshIfVisible, 30_000);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [read, errorMessage]);

  return { data, error, loading };
}
