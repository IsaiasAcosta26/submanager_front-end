// src/ui/hooks.ts
import { useEffect, useState } from 'react';
import { notificationsApi } from '../api/client';
import { getAccountId } from './config';

export function useUnreadCount(pollMs = 45000) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let alive = true;
    const run = async () => {
      try {
        const accountId = await getAccountId();
        const res = await notificationsApi.count(accountId);
        const n =
          typeof res.data === 'number'
            ? res.data
            : Number((res.data && (res.data.count ?? res.data)) || 0);
        if (alive) setCount(n);
      } catch {
        // silencioso
      }
    };

    run();
    const id = setInterval(run, pollMs);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [pollMs]);

  return count;
}
