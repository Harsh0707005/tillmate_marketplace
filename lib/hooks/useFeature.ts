import { useState, useEffect } from 'react';

export function useFeature(key: string, defaultValue = false) {
  const [isEnabled, setIsEnabled] = useState(defaultValue);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function checkFeature() {
      try {
        const res = await fetch(`/api/features/${key}`);
        if (res.ok) {
          const data = await res.json();
          setIsEnabled(data.enabled);
        }
      } catch (error) {
        console.error('Error checking feature flag:', error);
      } finally {
        setIsLoading(false);
      }
    }

    checkFeature();
  }, [key]);

  return { isEnabled, isLoading };
}
