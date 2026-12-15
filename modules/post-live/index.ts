import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

export type WidgetKind = 'small' | 'wide' | 'large';

type PostLiveNative = {
  /** Saves the fasting state and refreshes the live notification and widgets. */
  sync(json: string): Promise<void>;
  isIgnoringBatteryOptimizations(): boolean;
  openBatterySettings(): boolean;
  /** Asks the launcher to add a widget. Returns false when the launcher cannot. */
  requestPinWidget(kind: WidgetKind): boolean;
};

/**
 * Native live notification + home screen widgets (Android only).
 * Null in Expo Go and on other platforms, where the app falls back gracefully.
 */
export const PostLive: PostLiveNative | null =
  Platform.OS === 'android' ? requireOptionalNativeModule<PostLiveNative>('PostLive') : null;
