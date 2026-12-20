import { useCallback, useEffect, useState } from 'react';
import { initialize } from '../services/predictionService.js';

export function useHeartModel() {
  const [status, setStatus] = useState('loading');
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    initialize()
      .then((service) => {
        if (!active) return;
        setData(service);
        setStatus('ready');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
        setStatus('error');
      });
    return () => {
      active = false;
    };
  }, []);

  const predict = useCallback(
    (patient) => {
      if (!data) {
        throw new Error('The model is not ready yet.');
      }
      return data.predict(patient);
    },
    [data],
  );

  return { status, data, error, predict };
}
