import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { DateTimeSheet } from '@/components/DateTimeSheet';
import { Icon } from '@/components/Icon';
import { Button, Card, Chip, IconButton, PressableScale, Screen, T } from '@/components/ui';
import { MOODS } from '@/lib/data';
import { Fast, useStore } from '@/lib/store';
import { FONTS, useTheme } from '@/lib/theme';
import { formatClock, formatDuration, HOUR, MIN, relativeDay, uid } from '@/lib/time';
import { haptic } from '@/lib/util';

const GOALS: (number | null)[] = [null, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 36, 48, 72];

export default function EditFastScreen() {
  const c = useTheme();
  const { id, day } = useLocalSearchParams<{ id: string; day?: string }>();
  const { state, dispatch } = useStore();
  const existing = state.fasts.find((f) => f.id === id) ?? null;
  const isNew = !existing;

  const initial = useMemo<Fast>(() => {
    if (existing) return existing;
    const dayTs = day ? Number(day) : NaN;
    let end = Math.floor(Date.now() / (5 * MIN)) * 5 * MIN;
    if (Number.isFinite(dayTs) && dayTs > 0) {
      const d = new Date(dayTs);
      d.setHours(12, 0, 0, 0);
      end = Math.min(end, d.getTime());
    }
    return { id: uid(), start: end - 16 * HOUR, end, goalHours: 16, planName: '16:8' };
    // Computed once when the screen opens; later edits live in local state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState<number | null>(initial.end);
  const [goal, setGoal] = useState<number | null>(initial.goalHours);
  const [mood, setMood] = useState<number | undefined>(initial.mood);
  const [note, setNote] = useState(initial.note ?? '');
  const [picker, setPicker] = useState<'start' | 'end' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const running = end === null;
  const effectiveEnd = end ?? Date.now();
  const valid = effectiveEnd - start >= MIN && start <= Date.now();
  const h24 = state.settings.clock24;

  const save = () => {
    if (!valid) return;
    const goalName = goal === null ? 'Flexi' : goal < 24 ? `${goal}:${24 - goal}` : `${goal}h`;
    const keepName = existing && existing.goalHours === goal ? existing.planName : goalName;
    dispatch({
      type: 'upsertFast',
      fast: { ...initial, start, end, goalHours: goal, planName: keepName, mood, note: note.trim() || undefined },
    });
    haptic(state.settings, 'success');
    router.back();
  };

  const timeRow = (label: string, ts: number | null, onPress: (() => void) | null) => (
    <Pressable
      onPress={onPress ?? undefined}
      disabled={!onPress}
      style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}>
      <T weight="semibold" size={15} style={{ flex: 1 }}>
        {label}
      </T>
      <T weight="bold" size={15} color={ts === null ? c.primary : c.text}>
        {ts === null ? 'In progress' : `${relativeDay(ts)}, ${formatClock(ts, h24)}`}
      </T>
      {onPress ? <Icon name="chevronRight" size={14} color={c.faint} /> : null}
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen title={isNew ? 'Add fast' : running ? 'Current fast' : 'Edit fast'} right={<IconButton name="close" size={38} onPress={() => router.back()} />}>
        <Card style={{ alignItems: 'center', marginTop: 8, paddingVertical: 22 }}>
          <T sub weight="semibold">
            Duration
          </T>
          <T weight="heavy" size={38} color={valid ? c.text : c.danger}>
            {valid ? formatDuration(effectiveEnd - start, { hours: state.settings.durationFormat === 'hours' }) : 'Invalid times'}
          </T>
          {goal !== null && valid ? (
            <T size={13} weight="bold" color={(effectiveEnd - start) / HOUR >= goal ? c.success : c.sub} style={{ marginTop: 4 }}>
              {(effectiveEnd - start) / HOUR >= goal ? `✓ ${goal}h goal reached` : `${Math.round(((effectiveEnd - start) / HOUR / goal) * 100)}% of ${goal}h goal`}
            </T>
          ) : null}
        </Card>

        <Card style={{ marginTop: 12, paddingVertical: 2 }}>
          {timeRow('Started', start, () => setPicker('start'))}
          <View style={{ height: 1, backgroundColor: c.border }} />
          {timeRow('Ended', end, running ? null : () => setPicker('end'))}
        </Card>

        <T sub weight="semibold" size={13} style={{ marginTop: 22, marginBottom: 10 }}>
          GOAL
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {GOALS.map((g) => (
            <Chip key={String(g)} label={g === null ? 'Flexi' : `${g}h`} active={goal === g} onPress={() => setGoal(g)} />
          ))}
        </View>

        <T sub weight="semibold" size={13} style={{ marginTop: 22, marginBottom: 10 }}>
          MOOD
        </T>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {MOODS.map((m) => (
            <PressableScale
              key={m.v}
              onPress={() => setMood(mood === m.v ? undefined : m.v)}
              style={{
                width: 58,
                height: 62,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: mood === m.v ? c.primarySoft : c.card,
                borderWidth: 2,
                borderColor: mood === m.v ? c.primary : 'transparent',
              }}>
              <T size={22}>{m.e}</T>
              <T size={10} sub weight="semibold" style={{ marginTop: 2 }}>
                {m.label}
              </T>
            </PressableScale>
          ))}
        </View>

        <T sub weight="semibold" size={13} style={{ marginTop: 22, marginBottom: 10 }}>
          NOTE
        </T>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="How did it go?"
          placeholderTextColor={c.faint}
          multiline
          style={{
            backgroundColor: c.card,
            borderRadius: 16,
            padding: 14,
            minHeight: 90,
            color: c.text,
            fontFamily: FONTS.regular,
            fontSize: 15,
            textAlignVertical: 'top',
          }}
        />

        <Button title={isNew ? 'Add fast' : 'Save changes'} onPress={save} disabled={!valid} style={{ marginTop: 24 }} />
        {!isNew ? (
          <Button
            title={confirmDelete ? 'Tap again to delete' : 'Delete fast'}
            variant="danger"
            small
            icon="trash"
            onPress={() => {
              if (!confirmDelete) return setConfirmDelete(true);
              dispatch({ type: 'deleteFast', id: initial.id });
              router.back();
            }}
            style={{ marginTop: 10 }}
          />
        ) : null}
      </Screen>

      <DateTimeSheet
        visible={picker === 'start'}
        title="Start time"
        value={start}
        max={end !== null ? end - MIN : Date.now()}
        onClose={() => setPicker(null)}
        onSave={setStart}
      />
      <DateTimeSheet
        visible={picker === 'end'}
        title="End time"
        value={end ?? Date.now()}
        min={start + MIN}
        max={Date.now()}
        onClose={() => setPicker(null)}
        onSave={(ts) => setEnd(ts)}
      />
    </View>
  );
}
