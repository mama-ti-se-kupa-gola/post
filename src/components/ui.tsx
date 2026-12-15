import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  PressableProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  Switch,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FONTS, FontWeightKey, useTheme } from '@/lib/theme';
import { Icon, IconName } from './Icon';

type TProps = TextProps & {
  size?: number;
  weight?: FontWeightKey;
  color?: string;
  sub?: boolean;
  faint?: boolean;
  center?: boolean;
  style?: StyleProp<TextStyle>;
};

export function T({ size = 15, weight = 'regular', color, sub, faint, center, style, ...rest }: TProps) {
  const c = useTheme();
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: FONTS[weight],
          fontSize: size,
          color: color ?? (faint ? c.faint : sub ? c.sub : c.text),
          textAlign: center ? 'center' : undefined,
          includeFontPadding: false,
        },
        style,
      ]}
    />
  );
}

type PSProps = PressableProps & { style?: StyleProp<ViewStyle>; scaleTo?: number; children?: React.ReactNode };

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Pressable that gently shrinks while pressed. Layout styles apply to the pressable itself. */
export function PressableScale({ style, scaleTo = 0.96, children, onPressIn, onPressOut, disabled, ...rest }: PSProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) =>
    Animated.spring(scale, { toValue: v, useNativeDriver: true, speed: 40, bounciness: v === 1 ? 6 : 0 }).start();
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        to(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        to(1);
        onPressOut?.(e);
      }}
      style={[style, { transform: [{ scale }], opacity: disabled ? 0.45 : 1 }]}>
      {children}
    </AnimatedPressable>
  );
}

/** Fades and slides children in on mount. */
export function FadeIn({
  delay = 0,
  children,
  style,
  from = 14,
}: {
  delay?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  from?: number;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 420,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [v, delay]);
  return (
    <Animated.View
      style={[
        style,
        { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] },
      ]}>
      {children}
    </Animated.View>
  );
}

export function Card({ style, children }: { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const c = useTheme();
  return (
    <View
      style={[
        { backgroundColor: c.card, borderRadius: 20, padding: 16, borderWidth: c.mode === 'black' ? 0 : StyleSheet.hairlineWidth, borderColor: c.border },
        style,
      ]}>
      {children}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  style,
  disabled,
  small,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'soft' | 'ghost' | 'danger' | 'gradient';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  small?: boolean;
}) {
  const c = useTheme();
  const bg =
    variant === 'primary'
      ? c.primary
      : variant === 'soft'
        ? c.primarySoft
        : variant === 'danger'
          ? 'rgba(248,113,113,0.14)'
          : 'transparent';
  const fg =
    variant === 'primary' || variant === 'gradient'
      ? variant === 'gradient'
        ? '#FFFFFF'
        : c.onPrimary
      : variant === 'danger'
        ? c.danger
        : c.primary;
  const height = small ? 40 : 54;
  const inner = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height }}>
      {icon ? <Icon name={icon} size={small ? 16 : 19} color={fg} fill={icon === 'play' || icon === 'stop'} /> : null}
      <T weight="bold" size={small ? 14 : 17} color={fg}>
        {title}
      </T>
    </View>
  );
  return (
    <PressableScale onPress={onPress} disabled={disabled} style={[{ borderRadius: height / 2, overflow: 'hidden', backgroundColor: bg }, style]}>
      {variant === 'gradient' ? (
        <LinearGradient colors={[c.gradient[0], c.gradient[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          {inner}
        </LinearGradient>
      ) : (
        inner
      )}
    </PressableScale>
  );
}

export function IconButton({
  name,
  onPress,
  size = 40,
  color,
  bg,
}: {
  name: IconName;
  onPress: () => void;
  size?: number;
  color?: string;
  bg?: string;
}) {
  const c = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      hitSlop={8}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg ?? c.card,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name={name} size={size * 0.5} color={color ?? c.text} />
    </PressableScale>
  );
}

export function Segmented<V extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  const [w, setW] = React.useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const anim = useRef(new Animated.Value(idx)).current;
  useEffect(() => {
    Animated.spring(anim, { toValue: idx, useNativeDriver: true, speed: 18, bounciness: 6 }).start();
  }, [idx, anim]);
  const segW = w > 0 ? (w - 8) / options.length : 0;
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[{ flexDirection: 'row', backgroundColor: c.card2, borderRadius: 14, padding: 4 }, style]}>
      {segW > 0 ? (
        <Animated.View
          style={{
            position: 'absolute',
            top: 4,
            bottom: 4,
            left: 4,
            width: segW,
            borderRadius: 10,
            backgroundColor: c.isLight ? '#FFFFFF' : c.border,
            transform: [{ translateX: anim.interpolate({ inputRange: [0, Math.max(1, options.length - 1)], outputRange: [0, segW * Math.max(1, options.length - 1)] }) }],
          }}
        />
      ) : null}
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={{ flex: 1, paddingVertical: 8, alignItems: 'center' }}>
          <T weight={o.value === value ? 'bold' : 'semibold'} size={13} color={o.value === value ? c.text : c.sub}>
            {o.label}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

export function SectionTitle({
  title,
  icon,
  action,
  onAction,
  style,
}: {
  title: string;
  icon?: IconName;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', marginTop: 26, marginBottom: 12 }, style]}>
      {icon ? (
        <View style={{ marginRight: 8 }}>
          <Icon name={icon} size={18} color={c.primary} fill={icon === 'bookmark'} />
        </View>
      ) : null}
      <T weight="bold" size={20} style={{ flex: 1 }}>
        {title}
      </T>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <T weight="semibold" size={14} color={c.primary}>
            {action}
          </T>
          <Icon name="chevronRight" size={14} color={c.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Row({
  icon,
  emoji,
  title,
  subtitle,
  right,
  onPress,
  tint,
  last,
}: {
  icon?: IconName;
  emoji?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  tint?: string;
  last?: boolean;
}) {
  const c = useTheme();
  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 13,
        paddingHorizontal: 16,
        borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
        gap: 12,
      }}>
      {icon || emoji ? (
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            backgroundColor: tint ? `${tint}22` : c.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {emoji ? <T size={17}>{emoji}</T> : icon ? <Icon name={icon} size={18} color={tint ?? c.primary} /> : null}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <T weight="semibold" size={15}>
          {title}
        </T>
        {subtitle ? (
          <T sub size={12.5} style={{ marginTop: 2 }}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {right ?? (onPress ? <Icon name="chevronRight" size={16} color={c.faint} /> : null)}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} android_ripple={{ color: c.border }}>
      {content}
    </Pressable>
  ) : (
    content
  );
}

export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const c = useTheme();
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ false: c.card2, true: c.primary }}
      thumbColor={Platform.OS === 'android' ? (value ? '#FFFFFF' : c.faint) : undefined}
      ios_backgroundColor={c.card2}
    />
  );
}

export function Chip({
  label,
  active,
  onPress,
  style,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      style={[
        {
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 999,
          backgroundColor: active ? c.primary : c.card2,
        },
        style,
      ]}>
      <T weight="bold" size={13} color={active ? c.onPrimary : c.sub}>
        {label}
      </T>
    </PressableScale>
  );
}

export function Badge({ label, color }: { label: string; color?: string }) {
  const c = useTheme();
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: c.card2 }}>
      <T size={11} weight="semibold" color={color ?? c.sub}>
        {label}
      </T>
    </View>
  );
}

/** Scrollable page with safe-area padding and optional large title. */
export function Screen({
  title,
  right,
  children,
  scroll = true,
  contentStyle,
}: {
  title?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const header = title ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingBottom: 6 }}>
      <T weight="heavy" size={30} style={{ flex: 1 }}>
        {title}
      </T>
      {right}
    </View>
  ) : null;
  if (!scroll) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingHorizontal: 20 }}>
        {header}
        {children}
      </View>
    );
  }
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={[{ paddingTop: insets.top + 4, paddingHorizontal: 20, paddingBottom: 120 }, contentStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled">
      {header}
      {children}
    </ScrollView>
  );
}

/** Bottom sheet built on Modal with a spring slide-up. */
export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = React.useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 4 }).start();
    } else if (mounted) {
      Animated.timing(anim, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(
        () => setMounted(false),
      );
    }
  }, [visible, anim, mounted]);

  if (!mounted) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay, opacity: anim }]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <View style={{ flex: 1 }} pointerEvents="box-none" />
        <Animated.View
          style={{
            backgroundColor: c.card,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: 20,
            paddingTop: 10,
            paddingBottom: insets.bottom + 20,
            maxHeight: '90%',
            transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [600, 0] }) }],
          }}>
          <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.border, marginBottom: 14 }} />
          {title ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <T weight="heavy" size={21} style={{ flex: 1 }}>
                {title}
              </T>
              <IconButton name="close" size={34} onPress={onClose} bg={c.card2} />
            </View>
          ) : null}
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Small toast that slides down from the top. */
export function useToast() {
  const [msg, setMsg] = React.useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = React.useCallback((m: string) => {
    setMsg(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 1800);
  }, []);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return { msg, show };
}

export function Toast({ msg }: { msg: string | null }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;
  const [text, setText] = React.useState(msg);
  useEffect(() => {
    if (msg) setText(msg);
    Animated.spring(anim, { toValue: msg ? 1 : 0, useNativeDriver: true, speed: 16, bounciness: 6 }).start();
  }, [msg, anim]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: insets.top + 8,
        alignSelf: 'center',
        opacity: anim,
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }],
        backgroundColor: c.isLight ? '#111318' : '#F5F6FA',
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 999,
      }}>
      <T weight="bold" size={14} color={c.isLight ? '#FFFFFF' : '#0B0C10'}>
        {text ?? ''}
      </T>
    </Animated.View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: c.border }, style]} />;
}
