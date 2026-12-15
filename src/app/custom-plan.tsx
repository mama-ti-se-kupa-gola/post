import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Icon } from '@/components/Icon';
import { Button, Card, Chip, IconButton, Screen, T } from '@/components/ui';
import { Plan } from '@/lib/data';
import { findPlan, useStore } from '@/lib/store';
import { FONTS, useTheme } from '@/lib/theme';
import { uid } from '@/lib/time';
import { clamp, haptic } from '@/lib/util';

function defaultName(h: number) {
  return h < 24 ? `${h}:${24 - h}` : `${h}h`;
}

/** 24h clock face showing fasting vs eating split. */
function DayDial({ hours }: { hours: number }) {
  const c = useTheme();
  const size = 150;
  const r = 60;
  const cx = size / 2;
  const frac = Math.min(1, hours / 24);
  const a = frac * 2 * Math.PI;
  const x = cx + r * Math.sin(a);
  const y = cx - r * Math.cos(a);
  const large = frac > 0.5 ? 1 : 0;
  return (
    <Svg width={size} height={size}>
      <Circle cx={cx} cy={cx} r={r} stroke={hours >= 24 ? c.gradient[1] : c.success} strokeWidth={16} fill="none" opacity={hours >= 24 ? 1 : 0.85} />
      {hours < 24 ? (
        <Path d={`M ${cx} ${cx - r} A ${r} ${r} 0 ${large} 1 ${x} ${y}`} stroke={c.gradient[1]} strokeWidth={16} fill="none" strokeLinecap="butt" />
      ) : null}
    </Svg>
  );
}

export default function CustomPlanScreen() {
  const c = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, dispatch } = useStore();
  const editing = id ? state.customPlans.find((p) => p.id === id) : undefined;
  const base = findPlan(state, state.currentPlanId);
  const [hours, setHours] = useState<number>(editing?.fastHours ?? base.fastHours ?? 16);
  const [name, setName] = useState(editing?.name ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (repeat.current) clearInterval(repeat.current);
  }, []);

  const step = (d: number) => setHours((h) => clamp(h + d, 1, 168));
  const hold = (d: number) => {
    step(d);
    if (repeat.current) clearInterval(repeat.current);
    repeat.current = setInterval(() => step(d), 90);
  };
  const release = () => {
    if (repeat.current) clearInterval(repeat.current);
    repeat.current = null;
  };

  const save = (use: boolean) => {
    const plan: Plan = {
      id: editing?.id ?? `c${uid()}`,
      name: name.trim() || defaultName(hours),
      fastHours: hours,
      level: 'custom',
    };
    dispatch({ type: 'saveCustomPlan', plan });
    if (use) dispatch({ type: 'setPlan', planId: plan.id });
    haptic(state.settings, 'success');
    router.back();
  };

  const stepBtn = (d: number, icon: 'plus' | 'minus') => (
    <Pressable
      onPress={() => step(d)}
      onLongPress={() => hold(d)}
      onPressOut={release}
      delayLongPress={300}
      style={({ pressed }) => ({
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: pressed ? c.border : c.card2,
        alignItems: 'center',
        justifyContent: 'center',
      })}>
      <Icon name={icon} size={22} color={c.text} />
    </Pressable>
  );

  return (
    <Screen title={editing ? 'Edit template' : 'Custom plan'} right={<IconButton name="close" size={38} onPress={() => router.back()} />}>
      <Card style={{ alignItems: 'center', marginTop: 8, paddingVertical: 22 }}>
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          <DayDial hours={hours} />
          <View style={{ position: 'absolute', alignItems: 'center' }}>
            <T weight="heavy" size={26}>
              {defaultName(hours)}
            </T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 22, marginTop: 18 }}>
          {stepBtn(-1, 'minus')}
          <View style={{ alignItems: 'center', minWidth: 90 }}>
            <T weight="heavy" size={40}>
              {hours}h
            </T>
            <T sub size={13} weight="semibold">
              fasting
            </T>
          </View>
          {stepBtn(1, 'plus')}
        </View>
        {hours < 24 ? (
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.gradient[1] }} />
              <T sub size={13}>
                Fast {hours}h
              </T>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.success }} />
              <T sub size={13}>
                Eat {24 - hours}h
              </T>
            </View>
          </View>
        ) : (
          <T sub size={13} style={{ marginTop: 14 }}>
            Extended fast of {Math.floor(hours / 24)}d {hours % 24}h
          </T>
        )}
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
        {[13, 16, 18, 20, 23, 24, 36, 48].map((h) => (
          <Chip key={h} label={`${h}h`} active={hours === h} onPress={() => setHours(h)} />
        ))}
      </View>

      <T sub weight="semibold" size={13} style={{ marginTop: 22, marginBottom: 10 }}>
        TEMPLATE NAME
      </T>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder={defaultName(hours)}
        placeholderTextColor={c.faint}
        maxLength={24}
        style={{
          backgroundColor: c.card,
          borderRadius: 16,
          paddingHorizontal: 16,
          height: 52,
          color: c.text,
          fontFamily: FONTS.semibold,
          fontSize: 16,
        }}
      />

      <Button title="Save & use now" onPress={() => save(true)} style={{ marginTop: 24 }} />
      <Button title="Save as template" variant="soft" onPress={() => save(false)} style={{ marginTop: 10 }} />
      {editing ? (
        <Button
          title={confirmDelete ? 'Tap again to delete' : 'Delete template'}
          variant="danger"
          small
          icon="trash"
          onPress={() => {
            if (!confirmDelete) return setConfirmDelete(true);
            dispatch({ type: 'deleteCustomPlan', id: editing.id });
            router.back();
          }}
          style={{ marginTop: 10 }}
        />
      ) : null}
    </Screen>
  );
}
