import { router } from 'expo-router';
import React, { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { BarChart, LineChart } from '@/components/Charts';
import { Button, Card, FadeIn, IconButton, Row, Screen, SectionTitle, Segmented, T } from '@/components/ui';
import { TrackerKind, TRACKERS } from '@/lib/data';
import { activeFast, nextFastGoal, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { addDays, DAY, dayName, formatShortDuration, HOUR, relativeDay, startOfDay } from '@/lib/time';
import { formatWater, kgToDisplay, useNow } from '@/lib/util';

type Range = 'week' | 'month' | 'year' | 'all';

export default function ProgressScreen() {
  const c = useTheme();
  const { state } = useStore();
  const s = state.settings;
  const now = useNow(60_000);
  const [range, setRange] = useState<Range>('month');
  const [chartW, setChartW] = useState(0);
  const { width } = useWindowDimensions();
  const statW = (width - 40 - 8) / 2;

  const hrs = s.durationFormat === 'hours';
  const done = state.fasts.filter((f) => f.end !== null);
  const act = activeFast(state);
  const durations = done.map((f) => f.end! - f.start);
  const longest = Math.max(0, ...durations, act ? now - act.start : 0);
  const total = durations.reduce((a, d) => a + d, 0) + (act ? now - act.start : 0);
  const daySet = new Set(done.map((f) => startOfDay(f.end!)));
  if (act) daySet.add(startOfDay(now));

  // Streak of consecutive days with a completed fast, ending today or yesterday.
  let streak = 0;
  let cursor = startOfDay(now);
  if (!daySet.has(cursor)) cursor = addDays(cursor, -1);
  while (daySet.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  const avg = done.length ? durations.reduce((a, d) => a + d, 0) / done.length : 0;

  // Last 7 days of fasting hours.
  const bars = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(startOfDay(now), i - 6);
    const next = addDays(day, 1);
    let hours = 0;
    for (const f of state.fasts) {
      const end = f.end ?? now;
      const overlap = Math.min(end, next) - Math.max(f.start, day);
      if (overlap > 0) hours += overlap / HOUR;
    }
    return { label: i === 6 ? 'Today' : dayName(new Date(day).getDay()), value: hours, highlight: i === 6 };
  });
  const goal = nextFastGoal(state, now).goalHours;

  // Weight series
  const weights = state.entries
    .filter((e) => e.kind === 'weight' && typeof e.values.kg === 'number')
    .map((e) => ({ t: e.t, v: kgToDisplay(e.values.kg, s.weightUnit) }))
    .sort((a, b) => a.t - b.t);
  const span = range === 'week' ? 7 * DAY : range === 'month' ? 30 * DAY : range === 'year' ? 365 * DAY : 0;
  const rangeStart = span ? now - span : weights.length ? weights[0].t : now - 30 * DAY;
  const shown = weights.filter((w) => w.t >= rangeStart);
  const latest = weights[weights.length - 1];
  const firstW = weights[0];
  const goalW = s.goalWeightKg !== null ? kgToDisplay(s.goalWeightKg, s.weightUnit) : null;

  const lastEntry = (k: TrackerKind) => state.entries.find((e) => e.kind === k);
  const trackerSub = (k: TrackerKind) => {
    const e = lastEntry(k);
    if (!e) return 'No entries yet';
    if (k === 'mood') return `${relativeDay(e.t, now)}${e.note ? ` · ${e.note.slice(0, 30)}` : ''}`;
    const fields = TRACKERS[k].fields.filter((f) => e.values[f.key] !== undefined);
    const first = fields[0];
    if (!first) return relativeDay(e.t, now);
    return `${relativeDay(e.t, now)} · ${first.label} ${e.values[first.key]} ${first.unit}`;
  };
  const todayWater = state.water.filter((w) => w.t >= startOfDay(now)).reduce((a, w) => a + w.ml, 0);

  return (
    <Screen title="Progress" right={<IconButton name="gear" onPress={() => router.push('/settings')} size={38} />}>
      <FadeIn>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          <Stat w={statW} label="Fasts" value={`${done.length}`} />
          <Stat w={statW} label="Longest fast" value={longest ? formatShortDuration(longest, hrs) : '–'} />
          <Stat w={statW} label="Total fasting time" value={total ? formatShortDuration(total, hrs) : '–'} />
          <Stat w={statW} label="Days with fast" value={`${daySet.size}`} />
          <Stat w={statW} label="Current streak" value={`${streak} ${streak === 1 ? 'day' : 'days'}`} emoji={streak >= 3 ? '🔥' : undefined} />
          <Stat w={statW} label="Average fast" value={avg ? formatShortDuration(avg, hrs) : '–'} />
        </View>
      </FadeIn>

      <FadeIn delay={80}>
        <SectionTitle title="Last 7 days" icon="chart" />
        <Card>
          <View onLayout={(e) => setChartW(e.nativeEvent.layout.width)}>
            <BarChart bars={bars} width={chartW} goal={goal} />
          </View>
          <T faint size={11.5} style={{ marginTop: 6 }}>
            Hours spent fasting each day{goal ? ` · dashed line is your ${goal}h goal` : ''}
          </T>
        </Card>
      </FadeIn>

      <FadeIn delay={140}>
        <SectionTitle title="Weight" icon="flag" action="History" onAction={() => router.push({ pathname: '/tracker/[kind]', params: { kind: 'weight' } })} />
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <T faint weight="semibold" size={12}>
                CURRENT
              </T>
              <T weight="heavy" size={26}>
                {latest ? `${latest.v.toFixed(1)} ${s.weightUnit}` : '–'}
              </T>
            </View>
            {latest && firstW && weights.length > 1 ? (
              <View style={{ alignItems: 'flex-end' }}>
                <T faint weight="semibold" size={12}>
                  CHANGE
                </T>
                <T weight="heavy" size={18} color={latest.v <= firstW.v ? c.success : c.warning}>
                  {latest.v - firstW.v > 0 ? '+' : ''}
                  {(latest.v - firstW.v).toFixed(1)} {s.weightUnit}
                </T>
              </View>
            ) : null}
            {goalW !== null ? (
              <View style={{ alignItems: 'flex-end', marginLeft: 18 }}>
                <T faint weight="semibold" size={12}>
                  GOAL
                </T>
                <T weight="heavy" size={18} color={c.success}>
                  {goalW.toFixed(1)}
                </T>
              </View>
            ) : null}
          </View>
          <Segmented
            value={range}
            onChange={setRange}
            options={[
              { value: 'week', label: 'Week' },
              { value: 'month', label: 'Month' },
              { value: 'year', label: 'Year' },
              { value: 'all', label: 'All' },
            ]}
            style={{ marginBottom: 12 }}
          />
          <LineChart
            points={shown}
            width={chartW}
            color={TRACKERS.weight.color}
            goal={goalW}
            range={span ? [rangeStart, now] : undefined}
            unitLabel={s.weightUnit}
          />
          <Button
            title="Log weight"
            icon="plus"
            variant="soft"
            small
            onPress={() => router.push({ pathname: '/tracker/[kind]', params: { kind: 'weight', add: '1' } })}
            style={{ marginTop: 12 }}
          />
        </Card>
      </FadeIn>

      <FadeIn delay={200}>
        <SectionTitle title="Track more" icon="layers" />
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <Row
            emoji="💧"
            tint="#38BDF8"
            title="Water"
            subtitle={`Today · ${formatWater(todayWater, s.waterUnit, true)} of ${formatWater(s.waterGoalMl, s.waterUnit, true)}`}
            onPress={() => router.push('/water')}
          />
          {(['measurements', 'ketones', 'electrolytes', 'mood'] as TrackerKind[]).map((k, i, arr) => (
            <Row
              key={k}
              emoji={TRACKERS[k].emoji}
              tint={TRACKERS[k].color}
              title={TRACKERS[k].title}
              subtitle={trackerSub(k)}
              onPress={() => router.push({ pathname: '/tracker/[kind]', params: { kind: k } })}
              last={i === arr.length - 1}
            />
          ))}
        </Card>
      </FadeIn>
    </Screen>
  );
}

function Stat({ label, value, emoji, w }: { label: string; value: string; emoji?: string; w: number }) {
  const c = useTheme();
  return (
    <View style={{ width: w, backgroundColor: c.card, borderRadius: 18, paddingVertical: 16, alignItems: 'center' }}>
      <T sub size={12.5} weight="semibold">
        {label}
      </T>
      <T weight="heavy" size={24} style={{ marginTop: 4 }}>
        {emoji ? `${emoji} ` : ''}
        {value}
      </T>
    </View>
  );
}
