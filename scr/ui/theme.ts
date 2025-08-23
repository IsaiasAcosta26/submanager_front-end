// src/ui/theme.ts
// Tokens de diseño: colores, espacios, radios y sombras.
// Paleta: oscuro con acentos cálidos (violeta/azul suave).

export const colors = {
  bg: '#0a0f1c',         // fondo de la app
  card: '#0f172a',       // tarjetas / headers
  text: '#e5e7eb',       // texto principal
  muted: '#9ca3af',      // texto secundario
  border: '#1f2937',     // bordes/lines
  accent: '#8b5cf6',     // violeta suave (acción)
  accentAlt: '#6366f1',  // azul/violeta alterno (detalles)
  danger: '#ef4444',     // errores
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const radius = {
  sm: 8,
  md: 10,
  lg: 16,
  xl: 24,
} as const;

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    // Android
    elevation: 4,
  },
} as const;
