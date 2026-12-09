import { useEffect, useState } from "react";

// Vuelve a dibujar la pantalla cada cierto tiempo, para que los "hace X min" no queden congelados
export function useAhora(intervaloMs = 30000) {
  const [ahora, setAhora] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), intervaloMs);
    return () => clearInterval(id);
  }, [intervaloMs]);

  return ahora;
}
