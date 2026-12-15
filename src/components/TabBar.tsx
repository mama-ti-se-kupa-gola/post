import type { BottomTabBarProps } from 'expo-router/js-tabs';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { haptic } from '@/lib/util';
import { Icon, IconName } from './Icon';
import { T } from './ui';

const META: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Fast', icon: 'timer' },
  plans: { label: 'Plans', icon: 'plans' },
  journal: { label: 'Journal', icon: 'calendar' },
  me: { label: 'Progress', icon: 'me' },
};

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const c = useTheme();
  const { state: app } = useStore();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const routes = state.routes.filter((r) => META[r.name]);
  const activeName = state.routes[state.index]?.name;
  const activeIdx = Math.max(0, routes.findIndex((r) => r.name === activeName));
  const anim = useRef(new Animated.Value(activeIdx)).current;

  useEffect(() => {
    Animated.spring(anim, { toValue: activeIdx, useNativeDriver: true, speed: 16, bounciness: 7 }).start();
  }, [activeIdx, anim]);

  const slot = width / Math.max(1, routes.length);
  const pillW = 56;

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flexDirection: 'row',
        backgroundColor: c.bg,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: c.border,
        paddingTop: 8,
        paddingBottom: Math.max(insets.bottom, 10),
      }}>
      {width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 8,
            left: slot / 2 - pillW / 2,
            width: pillW,
            height: 32,
            borderRadius: 16,
            backgroundColor: c.primarySoft,
            transform: [
              {
                translateX: anim.interpolate({
                  inputRange: [0, Math.max(1, routes.length - 1)],
                  outputRange: [0, slot * Math.max(1, routes.length - 1)],
                }),
              },
            ],
          }}
        />
      ) : null}
      {routes.map((route) => {
        const meta = META[route.name];
        const focused = route.name === activeName;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={{ selected: focused }}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                haptic(app.settings, 'select');
                navigateToTab(route.key);
              }
            }}
            style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ height: 32, justifyContent: 'center' }}>
              <Icon name={meta.icon} size={22} color={focused ? c.primary : c.faint} strokeWidth={focused ? 2.3 : 2} />
            </View>
            <T size={11} weight={focused ? 'bold' : 'semibold'} color={focused ? c.text : c.faint} style={{ marginTop: 3 }}>
              {meta.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}
