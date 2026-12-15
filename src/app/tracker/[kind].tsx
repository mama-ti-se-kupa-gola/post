import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { LineChart } from '@/components/Charts';
import { DateTimeSheet } from '@/components/DateTimeSheet';
import { Icon } from '@/components/Icon';
import { Button, Card, Chip, FadeIn, IconButton, PressableScale, Screen, SectionTitle, T, Toast, useToast } from '@/components/ui';
import { MOODS, TrackerKind, TRACKERS } from '@/lib/data';
import { newEntry, useStore } from '@/lib/store';
import { FONTS, useTheme } from '@/lib/theme';
import { formatClock, relativeDay } from '@/lib/time';
import { displayToKg, haptic, kgToDisplay, parseNumber } from '@/lib/util';

const KINDS: TrackerKind[] = ['weight', 'measurements', 'ketones', 'electrolytes', 'mood'];

export default function TrackerScreen() {
  const c = useTheme();
  const params = useLocalSearchParams<{ kind: string; add?: string }>();
  const kind: TrackerKind = KINDS.includes(params.kind as TrackerKind) ? (params.kind as TrackerKind) : 'weight';
  const meta = TRACKERS[kind];
  const { state, dispatch } = useStore();
  const s = state.settings;
  const toast = useToast();

  const unitFor = (key: string, unit: string) => (kind === 'weight' && key === 'kg' ? s.weightUnit : unit);
  const [values, setValues] = useState<Record<string, string>>({});
  const [mood, setMood] = useState<number | undefined>(undefined);
  const [note, setNote] = useState('');
  const [when, setWhen] = useState<number | null>(null);
  const [pickWhen, setPickWhen] = useState(false);
  const [chartField, setChartField] = useState(meta.fields[0]?.key ?? '');
  const [chartW, setChartW] = useState(0);
  const [goalText, setGoalText] = useState(
    s.goalWeightKg !== null ? kgToDisplay(s.goalWeightKg, s.weightUnit).toFixed(1) : '',
  );

  const entries = state.entries.filter((e) => e.kind === kind);

  const save = () => {
    const parsed: Record<string, number> = {};
    for (const f of meta.fields) {
      const v = parseNumber(values[f.key] ?? '');
      if (v === null) continue;
      if (v < 0) continue;
      parsed[f.key] = kind === 'weight' && f.key === 'kg' ? Math.round(displayToKg(v, s.weightUnit) * 100) / 100 : v;
    }
    if (kind === 'mood') {
      if (mood === undefined && !note.trim()) return toast.show('Pick a mood or write a note');
    } else if (Object.keys(parsed).length === 0) {
      return toast.show('Enter at least one value');
    }
    dispatch({
      type: 'addEntry',
      entry: newEntry(kind, parsed, when ?? Date.now(), { mood, note: note.trim() || undefined }),
    });
    setValues({});
    setMood(undefined);
    setNote('');
    setWhen(null);
    haptic(s, 'success');
    toast.show('Saved ✓');
  };

  const chartMeta = meta.fields.find((f) => f.key === chartField);
  const points = entries
    .filter((e) => typeof e.values[chartField] === 'number')
    .map((e) => ({
      t: e.t,
      v: kind === 'weight' && chartField === 'kg' ? kgToDisplay(e.values.kg, s.weightUnit) : e.values[chartField],
    }))
    .sort((a, b) => a.t - b.t);

  const inputStyle = {
    backgroundColor: c.card2,
    borderRadius: 14,
    height: 50,
    paddingHorizontal: 14,
    color: c.text,
    fontFamily: FONTS.bold,
    fontSize: 18,
    flex: 1,
    minWidth: 0,
  } as const;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen title={meta.title} right={<IconButton name="close" size={38} onPress={() => router.back()} />}>
        <T sub size={14} style={{ marginBottom: 14 }}>
          {meta.emoji} {meta.description}
        </T>

        <FadeIn>
          <Card>
            {kind === 'mood' ? (
              <>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  {MOODS.map((m) => (
                    <PressableScale
                      key={m.v}
                      onPress={() => setMood(mood === m.v ? undefined : m.v)}
                      style={{
                        width: 56,
                        height: 62,
                        borderRadius: 16,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: mood === m.v ? c.primarySoft : c.card2,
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
              </>
            ) : (
              <View style={{ gap: 10 }}>
                {meta.fields.map((f) => (
                  <View key={f.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <T weight="semibold" style={{ width: 84 }}>
                      {f.label}
                    </T>
                    <TextInput
                      value={values[f.key] ?? ''}
                      onChangeText={(t) => setValues((v) => ({ ...v, [f.key]: t }))}
                      keyboardType="decimal-pad"
                      placeholder="–"
                      placeholderTextColor={c.faint}
                      autoFocus={params.add === '1' && f === meta.fields[0]}
                      style={inputStyle}
                    />
                    <T sub weight="semibold" style={{ width: 52 }}>
                      {unitFor(f.key, f.unit)}
                    </T>
                  </View>
                ))}
              </View>
            )}

            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={kind === 'mood' ? 'Write a note…' : 'Note (optional)'}
              placeholderTextColor={c.faint}
              multiline={kind === 'mood'}
              style={{
                backgroundColor: c.card2,
                borderRadius: 14,
                minHeight: kind === 'mood' ? 90 : 46,
                padding: 12,
                marginTop: 12,
                color: c.text,
                fontFamily: FONTS.regular,
                fontSize: 15,
                textAlignVertical: kind === 'mood' ? 'top' : 'center',
              }}
            />

            <Pressable onPress={() => setPickWhen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 }}>
              <Icon name="clock" size={16} color={c.sub} />
              <T sub weight="semibold" style={{ flex: 1 }}>
                {when === null ? 'Now' : `${relativeDay(when)}, ${formatClock(when, s.clock24)}`}
              </T>
              <T weight="semibold" color={c.primary} size={14}>
                Change
              </T>
            </Pressable>

            <Button title="Save entry" onPress={save} style={{ marginTop: 14 }} />
          </Card>
        </FadeIn>

        {kind === 'weight' ? (
          <FadeIn delay={60}>
            <Card style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <T weight="semibold" style={{ width: 92 }}>
                Goal weight
              </T>
              <TextInput
                value={goalText}
                onChangeText={setGoalText}
                onEndEditing={() => {
                  const v = parseNumber(goalText);
                  dispatch({ type: 'settings', patch: { goalWeightKg: v !== null && v > 0 ? displayToKg(v, s.weightUnit) : null } });
                  if (v !== null && v > 0) toast.show('Goal saved');
                }}
                keyboardType="decimal-pad"
                placeholder="Optional"
                placeholderTextColor={c.faint}
                style={inputStyle}
              />
              <T sub weight="semibold" style={{ width: 56 }}>
                {s.weightUnit}
              </T>
            </Card>
          </FadeIn>
        ) : null}

        {kind !== 'mood' ? (
          <FadeIn delay={100}>
            <SectionTitle title="Trend" icon="chart" />
            <Card>
              {meta.fields.length > 1 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                  {meta.fields.map((f) => (
                    <Chip key={f.key} label={f.label} active={chartField === f.key} onPress={() => setChartField(f.key)} />
                  ))}
                </View>
              ) : null}
              <View onLayout={(e) => setChartW(e.nativeEvent.layout.width)}>
                <LineChart
                  points={points}
                  width={chartW}
                  color={meta.color}
                  goal={kind === 'weight' && s.goalWeightKg !== null ? kgToDisplay(s.goalWeightKg, s.weightUnit) : null}
                  unitLabel={chartMeta ? unitFor(chartMeta.key, chartMeta.unit) : undefined}
                  format={(v) => (chartMeta && chartMeta.decimals === 0 ? `${Math.round(v)}` : v.toFixed(1))}
                />
              </View>
            </Card>
          </FadeIn>
        ) : null}

        <FadeIn delay={140}>
          <SectionTitle title="History" icon="calendar" />
          {entries.length === 0 ? (
            <T sub>No entries yet.</T>
          ) : (
            <View style={{ gap: 8 }}>
              {entries.slice(0, 100).map((e) => {
                const moodE = MOODS.find((m) => m.v === e.mood);
                const parts = meta.fields
                  .filter((f) => typeof e.values[f.key] === 'number')
                  .map((f) => {
                    const v = kind === 'weight' && f.key === 'kg' ? kgToDisplay(e.values.kg, s.weightUnit) : e.values[f.key];
                    return `${f.label} ${v.toFixed(f.decimals)} ${unitFor(f.key, f.unit)}`;
                  });
                return (
                  <Card key={e.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 }}>
                    {moodE ? <T size={24}>{moodE.e}</T> : null}
                    <View style={{ flex: 1 }}>
                      {parts.length ? (
                        <T weight="bold" size={15}>
                          {parts.join(' · ')}
                        </T>
                      ) : null}
                      {e.note ? (
                        <T sub size={13.5} style={{ marginTop: parts.length ? 3 : 0 }}>
                          {e.note}
                        </T>
                      ) : null}
                      <T faint size={12} style={{ marginTop: 3 }}>
                        {relativeDay(e.t)}, {formatClock(e.t, s.clock24)}
                      </T>
                    </View>
                    <IconButton
                      name="trash"
                      size={32}
                      bg={c.card2}
                      color={c.sub}
                      onPress={() => {
                        dispatch({ type: 'deleteEntry', id: e.id });
                        toast.show('Deleted');
                      }}
                    />
                  </Card>
                );
              })}
            </View>
          )}
        </FadeIn>
      </Screen>
      <Toast msg={toast.msg} />
      <DateTimeSheet
        visible={pickWhen}
        title="Entry time"
        value={when ?? Date.now()}
        max={Date.now() + 60_000}
        onClose={() => setPickWhen(false)}
        onSave={setWhen}
      />
    </View>
  );
}
