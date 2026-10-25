import { colors, spacing, radius, typography } from '../theme/colors';

export { colors, spacing, radius, typography };

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 8,
  },
};

export const zIndex = {
  base: 0,
  card: 1,
  fab: 10,
  overlay: 20,
  toast: 30,
};

export const tokens = {
  colors,
  spacing,
  radius,
  typography,
  shadows,
  zIndex,
};

export default tokens;