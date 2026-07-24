// Copy dependiente del módulo para el flujo de crear reporte (Bloque D). Fauna mantiene
// exactamente el texto que ya tenía (Bloque C lo definió como contenido del módulo, no del
// shell); Baches trae el suyo. Un módulo nuevo que no esté acá cae al copy genérico por defecto.
export interface ModuleCopy {
  searchPlaceholder: string;
  otherLabel: string;
  otherPlaceholder: string;
  descriptionPlaceholder: string;
}

const DEFAULT_COPY: ModuleCopy = {
  searchPlaceholder: 'Buscar categoría',
  otherLabel: '¿Algo más para aclarar? (opcional)',
  otherPlaceholder: 'Aclaranos qué es',
  descriptionPlaceholder: 'Descripción (opcional)',
};

const MODULE_COPY: Record<string, ModuleCopy> = {
  fauna: {
    searchPlaceholder: 'Buscar animal',
    otherLabel: '¿Qué animal viste? (opcional)',
    otherPlaceholder: 'Aclaranos el animal',
    descriptionPlaceholder: '¿Cómo era el animal? ¿Estaba herido?',
  },
  baches: {
    searchPlaceholder: 'Buscar categoría',
    otherLabel: '¿Algo más para aclarar? (opcional)',
    otherPlaceholder: 'Aclaranos qué es',
    descriptionPlaceholder: '¿Cómo es el bache? ¿Afecta el tránsito?',
  },
};

export function getModuleCopy(moduleKey: string | undefined): ModuleCopy {
  if (!moduleKey) return DEFAULT_COPY;
  return MODULE_COPY[moduleKey] ?? DEFAULT_COPY;
}
