import { Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Shared top safe-area inset with Android StatusBar.currentHeight fallback.
 */
export function useTopInset(): number {
  const insets = useSafeAreaInsets();
  return Math.max(insets.top, Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0);
}
