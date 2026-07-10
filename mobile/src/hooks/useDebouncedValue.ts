import { useEffect, useState } from 'react';

// Devuelve una copia con debounce de `value` que se actualiza tras `delayMs` sin cambios.
// Sirve para no refiltrar la búsqueda del mapa en cada tecla.
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  return debounced;
}
