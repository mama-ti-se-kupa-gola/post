import { router } from 'expo-router';
import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { BarChart } from '@/components/Charts';
import { Icon } from '@/components/Icon';
import { Button, Card, FadeIn, IconButton, PressableScale, Screen, SectionTitle, T, Toast, useToast } from '@/components/ui';
import { useStore } from '@/lib/store';
import { FONTS, hexToRgba, useTheme } from '@/lib/theme';
import { addDays, dayName, formatClock, startOfDay } from '@/lib/time';
import { formatWater, haptic, ML_PER_OZ, parseNumber, useNow } from '@/lib/util';

export default function WaterScreen() {
  const c = useTheme();
  const { state, dispatch } = useStore();
  const s = state.settings;
  const now = useNow(60_000);
  const toast = useToast();
  const [custom, setCustom] = useState('');
  const [chartW, setChartW] = useState(0);

  const dayStart = startOfDay(now);
  const today = state.water.filter((w) => w.t >= dayStart);
  const total = today.reduce((a, w) => a + w.ml, 0);
  const pct = Math.min(1, total / Math.max(1, s.waterGoalMl));
  const size = 180;
  const r = 76;
  const circ = 2 * Math.PI * r;

  const add = (ml: number) => {
    if (ml <= 0) return;
    dispatch({ type: 'addWater', ml, t: Date.now() });
    haptic(s, 'light');
    toast.show(`+${formatWater(ml, s.waterUnit)} 💧`);
  };

  const bars = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(dayStart, i - 6);
    const next = addDays(day, 1);
    const ml = state.water.filter((w) => w.t >= day && w.t < next).reduce((a, w) => a + w.ml, 0);
    return {
      label: i === 6 ? 'Today' : dayName(new Date(day).getDay()),
      value: s.waterUnit === 'oz' ? ml / ML_PER_OZ : ml / 1000,
      highlight: i === 6,
    };
  });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen title="Water" right={<IconButton name="close" size={38} onPress={() => router.back()} />}>
        <FadeIn>
          <Card style={{ alignItems: 'center', marginTop: 8, paddingVertical: 24 }}>
            <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={size} height={size} style={{ position: 'absolute' }}>
                <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.track} strokeWidth={16} fill="none" />
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={c.water}
                  strokeWidth={16}
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${circ * pct} ${circ}`}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              </Svg>
              <Icon name="drop" size={26} color={c.water} fill />
              <T weight="heavy" size={30} style={{ marginTop: 4 }}>
                {formatWater(total, s.waterUnit, true)}
              </T>
              <T sub size={13} weight="semibold">
                of {formatWater(s.waterGoalMl, s.waterUnit, true)}
              </T>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 20, alignSelf: 'stretch' }}>
              {s.waterSizes.map((ml, i) => (
                <PressableScale
                  key={i}
                  onPress={() => add(ml)}
                  style={{
                    flex: 1,
                    height: 46,
                    borderRadius: 23,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                    gap: 6,
                    backgroundColor: hexToRgba(c.water, 0.12),
                  }}>
                  <Icon name="plus" size={14} color={c.water} strokeWidth={2.6} />
                  <T weight="bold">{formatWater(ml, s.waterUnit)}</T>
                </PressableScale>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, alignSelf: 'stretch' }}>
              <TextInput
                value={custom}
                onChangeText={setCustom}
                placeholder={`Custom amount (${s.waterUnit})`}
                placeholderTextColor={c.faint}
                keyboardType="numeric"
                style={{
                  flex: 1,
                  minWidth: 0,
                  backgroundColor: c.card2,
                  borderRadius: 23,
                  height: 46,
                  paddingHorizontal: 18,
                  color: c.text,
                  fontFamily: FONTS.semibold,
                  fontSize: 15,
                }}
              />
              <Button
                title="Add"
                small
                onPress={() => {
                  const v = parseNumber(custom);
                  if (v === null || v <= 0) return;
                  add(s.waterUnit === 'oz' ? v * ML_PER_OZ : v);
                  setCustom('');
                }}
                style={{ paddingHorizontal: 22, height: 46, justifyContent: 'center' }}
              />
            </View>
          </Card>
        </FadeIn>

        <FadeIn delay={80}>
          <SectionTitle title="Last 7 days" icon="chart" />
          <Card>
            <View onLayout={(e) => setChartW(e.nativeEvent.layout.width)}>
              <BarChart bars={bars} width={chartW} goal={s.waterUnit === 'oz' ? s.waterGoalMl / ML_PER_OZ : s.waterGoalMl / 1000} />
            </View>
            <T faint size={11.5} style={{ marginTop: 6 }}>
              {s.waterUnit === 'oz' ? 'Ounces' : 'Litres'} per day · change your goal in Settings
            </T>
          </Card>
        </FadeIn>

        <FadeIn delay={140}>
          <SectionTitle title="Today" icon="drop" />
          {today.length === 0 ? (
            <T sub>Nothing logged yet today.</T>
          ) : (
            <Card style={{ paddingVertical: 4 }}>
              {today.map((w, i) => (
                <View
                  key={w.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    borderBottomWidth: i === today.length - 1 ? 0 : 1,
                    borderBottomColor: c.border,
                  }}>
                  <T weight="bold" style={{ flex: 1 }}>
                    {formatWater(w.ml, s.waterUnit)}
                  </T>
                  <T sub style={{ marginRight: 12 }}>
                    {formatClock(w.t, s.clock24)}
                  </T>
                  <IconButton
                    name="trash"
                    size={32}
                    bg={c.card2}
                    color={c.sub}
                    onPress={() => {
                      dispatch({ type: 'removeWater', id: w.id });
                      toast.show('Removed');
                    }}
                  />
                </View>
              ))}
            </Card>
          )}
        </FadeIn>
      </Screen>
      <Toast msg={toast.msg} />
    </View>
  );
}
