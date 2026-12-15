import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { addDays, formatClock, HOUR, MIN, relativeDay } from '@/lib/time';
import { Icon } from './Icon';
import { Button, Chip, Sheet, T } from './ui';

function Stepper({ label, onUp, onDown }: { label: string; onUp: () => void; onDown: () => void }) {
  const c = useTheme();
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null);
  const hold = (fn: () => void) => {
    fn();
    if (repeat.current) clearInterval(repeat.current);
    repeat.current = setInterval(fn, 110);
  };
  const release = () => {
    if (repeat.current) clearInterval(repeat.current);
    repeat.current = null;
  };
  useEffect(() => release, []);
  const btn = (icon: 'plus' | 'minus', fn: () => void) => (
    <Pressable
      onPress={fn}
      onLongPress={() => hold(fn)}
      onPressOut={release}
      delayLongPress={300}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 64,
        height: 44,
        borderRadius: 14,
        backgroundColor: pressed ? c.border : c.card2,
        alignItems: 'center',
        justifyContent: 'center',
      })}>
      <Icon name={icon} size={20} color={c.text} />
    </Pressable>
  );
  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      {btn('plus', onUp)}
      <T weight="heavy" size={44} style={{ minWidth: 80, textAlign: 'center' }}>
        {label}
      </T>
      {btn('minus', onDown)}
    </View>
  );
}

export function DateTimeSheet({
  visible,
  title,
  value,
  min,
  max,
  onClose,
  onSave,
  timeOnly,
}: {
  timeOnly?: boolean;
  visible: boolean;
  title: string;
  value: number;
  min?: number;
  max?: number;
  onClose: () => void;
  onSave: (ts: number) => void;
}) {
  const c = useTheme();
  const { state } = useStore();
  const h24 = state.settings.clock24;
  const [ts, setTs] = useState(value);

  useEffect(() => {
    if (visible) setTs(Math.floor(value / MIN) * MIN);
  }, [visible, value]);

  const d = new Date(ts);
  const hours = d.getHours();
  const minutes = d.getMinutes();
  const hourLabel = h24 ? String(hours).padStart(2, '0') : String(hours % 12 === 0 ? 12 : hours % 12);
  // Compare at minute precision: the picker works in whole minutes.
  const minF = min !== undefined ? Math.floor(min / MIN) * MIN : undefined;
  const maxF = max !== undefined ? Math.ceil(max / MIN) * MIN : undefined;
  const invalid = (minF !== undefined && ts < minF) || (maxF !== undefined && ts > maxF);

  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {!timeOnly ? (
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <Pressable
          onPress={() => setTs((v) => addDays(v, -1))}
          hitSlop={10}
          style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.card2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chevronLeft" size={20} color={c.text} />
        </Pressable>
        <T weight="bold" size={18}>
          {relativeDay(ts)}
        </T>
        <Pressable
          onPress={() => setTs((v) => addDays(v, 1))}
          hitSlop={10}
          style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.card2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chevronRight" size={20} color={c.text} />
        </Pressable>
      </View>
      ) : null}

      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 18 }}>
        <Stepper label={hourLabel} onUp={() => setTs((v) => v + HOUR)} onDown={() => setTs((v) => v - HOUR)} />
        <T weight="heavy" size={40} sub>
          :
        </T>
        <Stepper
          label={String(minutes).padStart(2, '0')}
          onUp={() => setTs((v) => v + 5 * MIN - (new Date(v).getMinutes() % 5) * MIN)}
          onDown={() => setTs((v) => v - (new Date(v).getMinutes() % 5 === 0 ? 5 : new Date(v).getMinutes() % 5) * MIN)}
        />
        {!h24 ? (
          <T weight="bold" size={20} sub style={{ marginLeft: 4 }}>
            {hours < 12 ? 'AM' : 'PM'}
          </T>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 20 }}>
        {!timeOnly ? <Chip label="Now" onPress={() => setTs(Math.floor(Date.now() / MIN) * MIN)} /> : null}
        <Chip label="−1 min" onPress={() => setTs((v) => v - MIN)} />
        <Chip label="+1 min" onPress={() => setTs((v) => v + MIN)} />
        <Chip label="−30 min" onPress={() => setTs((v) => v - 30 * MIN)} />
        <Chip label="+30 min" onPress={() => setTs((v) => v + 30 * MIN)} />
      </View>

      <T center sub size={13} style={{ marginTop: 16, minHeight: 18 }} color={invalid ? c.danger : undefined}>
        {invalid
          ? minF !== undefined && ts < minF
            ? `Must be after ${relativeDay(minF)}, ${formatClock(minF, h24)}`
            : `Must be before ${relativeDay(max ?? 0)}, ${formatClock(max ?? 0, h24)}`
          : timeOnly
            ? formatClock(ts, h24)
            : `${relativeDay(ts)}, ${formatClock(ts, h24)}`}
      </T>

      <Button
        title="Save"
        onPress={() => {
          if (invalid) return;
          let out = ts;
          if (min !== undefined && out < min) out = min;
          if (max !== undefined && out > max) out = max;
          onSave(out);
          onClose();
        }}
        disabled={invalid}
        style={{ marginTop: 16 }}
      />
    </Sheet>
  );
}
