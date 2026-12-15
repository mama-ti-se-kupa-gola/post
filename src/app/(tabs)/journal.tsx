import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { LayoutAnimation, Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Icon } from '@/components/Icon';
import { Button, Card, FadeIn, IconButton, PressableScale, Screen, T } from '@/components/ui';
import { MOODS } from '@/lib/data';
import { Fast, useStore } from '@/lib/store';
import { gradientAt, useTheme } from '@/lib/theme';
import { dayName, formatClock, formatDuration, HOUR, monthName, relativeDay, startOfDay } from '@/lib/time';
import { useNow } from '@/lib/util';

export default function JournalScreen() {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const { state } = useStore();
  const s = state.settings;
  const now = useNow(30_000);
  const today = new Date(now);
  const [ym, setYm] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [selected, setSelected] = useState<number | null>(null);

  const cellW = Math.floor((width - 40 - 24) / 7);

  // Map day start -> fasts that ended (or are running) on that day.
  const byDay = useMemo(() => {
    const map = new Map<number, Fast[]>();
    for (const f of state.fasts) {
      const key = startOfDay(f.end ?? now);
      const arr = map.get(key) ?? [];
      arr.push(f);
      map.set(key, arr);
    }
    return map;
  }, [state.fasts, now]);

  const first = new Date(ym.y, ym.m, 1);
  const daysInMonth = new Date(ym.y, ym.m + 1, 0).getDate();
  const offset = s.weekStartsMonday ? (first.getDay() + 6) % 7 : first.getDay();
  const cells: (number | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(ym.y, ym.m, i + 1).getTime()),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const headers = Array.from({ length: 7 }, (_, i) => dayName(s.weekStartsMonday ? (i + 1) % 7 : i).slice(0, 2));

  const monthStart = first.getTime();
  const monthEnd = new Date(ym.y, ym.m + 1, 1).getTime();
  const monthFasts = state.fasts.filter((f) => {
    const t = f.end ?? now;
    return t >= monthStart && t < monthEnd;
  });
  const listed = selected !== null ? (byDay.get(selected) ?? []) : monthFasts;
  const totalH = monthFasts.reduce((a, f) => a + ((f.end ?? now) - f.start) / HOUR, 0);
  const done = monthFasts.filter((f) => f.end !== null);
  const reachedCount = done.filter((f) => f.goalHours !== null && (f.end! - f.start) / HOUR >= f.goalHours).length;

  const shiftMonth = (d: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelected(null);
    setYm(({ y, m }) => {
      const nm = m + d;
      return { y: y + Math.floor(nm / 12), m: ((nm % 12) + 12) % 12 };
    });
  };

  return (
    <Screen
      title="Journal"
      right={<IconButton name="plus" onPress={() => router.push({ pathname: '/fast/[id]', params: { id: 'new' } })} size={38} />}>
      <FadeIn>
        <Card style={{ marginTop: 8, paddingHorizontal: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, paddingHorizontal: 4 }}>
            <T weight="heavy" size={18} style={{ flex: 1 }}>
              {monthName(ym.m, true)} {ym.y}
            </T>
            <IconButton name="chevronLeft" size={34} bg={c.card2} onPress={() => shiftMonth(-1)} />
            <View style={{ width: 8 }} />
            <IconButton name="chevronRight" size={34} bg={c.card2} onPress={() => shiftMonth(1)} />
          </View>
          <View style={{ flexDirection: 'row' }}>
            {headers.map((h, i) => (
              <T key={i} faint weight="bold" size={11} center style={{ width: cellW }}>
                {h}
              </T>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
            {cells.map((ts, i) => {
              if (ts === null) return <View key={i} style={{ width: cellW, height: cellW + 4 }} />;
              const fasts = byDay.get(ts) ?? [];
              const best = fasts.reduce((a, f) => Math.max(a, ((f.end ?? now) - f.start) / HOUR), 0);
              const goal = fasts.find((f) => f.goalHours !== null)?.goalHours ?? 16;
              const pct = fasts.length ? Math.min(1, best / goal) : 0;
              const isToday = ts === startOfDay(now);
              const isSel = ts === selected;
              const ringD = Math.min(cellW - 6, 38);
              const r = ringD / 2 - 2.5;
              const circ = 2 * Math.PI * r;
              const full = pct >= 1;
              return (
                <Pressable
                  key={i}
                  onPress={() => {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setSelected(isSel ? null : ts);
                  }}
                  style={{ width: cellW, height: cellW + 4, alignItems: 'center', justifyContent: 'center' }}>
                  <View
                    style={{
                      width: ringD,
                      height: ringD,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: ringD / 2,
                      backgroundColor: isSel ? c.primarySoft : full ? gradientAt(c.gradient, 0.35) : 'transparent',
                    }}>
                    {fasts.length && !full ? (
                      <Svg width={ringD} height={ringD} style={{ position: 'absolute' }}>
                        <Circle cx={ringD / 2} cy={ringD / 2} r={r} stroke={c.track} strokeWidth={3} fill="none" />
                        <Circle
                          cx={ringD / 2}
                          cy={ringD / 2}
                          r={r}
                          stroke={gradientAt(c.gradient, pct * 0.6)}
                          strokeWidth={3}
                          fill="none"
                          strokeLinecap="round"
                          strokeDasharray={`${circ * pct} ${circ}`}
                          transform={`rotate(-90 ${ringD / 2} ${ringD / 2})`}
                        />
                      </Svg>
                    ) : null}
                    <T
                      weight={isToday || full ? 'heavy' : 'semibold'}
                      size={13}
                      color={full ? '#FFFFFF' : isToday ? c.primary : ts > now ? c.faint : c.text}>
                      {new Date(ts).getDate()}
                    </T>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', marginTop: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.border }}>
            <MiniStat label="Fasts" value={`${monthFasts.length}`} />
            <MiniStat label="Hours" value={`${Math.round(totalH)}`} />
            <MiniStat label="Goals hit" value={`${reachedCount}`} />
            <MiniStat label="Average" value={done.length ? formatDuration(done.reduce((a, f) => a + (f.end! - f.start), 0) / done.length, { hours: s.durationFormat === 'hours' }) : '–'} />
          </View>
        </Card>
      </FadeIn>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 24, marginBottom: 10 }}>
        <T weight="bold" size={18} style={{ flex: 1 }}>
          {selected !== null ? relativeDay(selected, now) : `${monthName(ym.m, true)} fasts`}
        </T>
        {selected !== null ? (
          <Pressable onPress={() => setSelected(null)} hitSlop={8}>
            <T weight="semibold" size={14} color={c.primary}>
              Show month
            </T>
          </Pressable>
        ) : null}
      </View>

      {listed.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
          <T size={30}>🗓️</T>
          <T sub size={14} style={{ marginTop: 8 }} center>
            {selected !== null ? 'No fasts on this day.' : 'No fasts this month yet.'}
          </T>
          <Button
            title="Add a past fast"
            small
            variant="soft"
            icon="plus"
            onPress={() =>
              router.push({
                pathname: '/fast/[id]',
                params: { id: 'new', day: String(selected ?? '') },
              })
            }
            style={{ marginTop: 14, paddingHorizontal: 18 }}
          />
        </Card>
      ) : (
        <View style={{ gap: 8 }}>
          {listed.map((f, i) => (
            <FadeIn key={f.id} delay={Math.min(i, 8) * 40}>
              <FastRow fast={f} now={now} clock24={s.clock24} hoursFormat={s.durationFormat === 'hours'} />
            </FadeIn>
          ))}
        </View>
      )}
    </Screen>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <T weight="heavy" size={16}>
        {value}
      </T>
      <T faint size={11} weight="semibold">
        {label}
      </T>
    </View>
  );
}

function FastRow({ fast, now, clock24, hoursFormat }: { fast: Fast; now: number; clock24: boolean; hoursFormat: boolean }) {
  const c = useTheme();
  const end = fast.end ?? now;
  const hours = (end - fast.start) / HOUR;
  const pct = fast.goalHours ? Math.min(1, hours / fast.goalHours) : 1;
  const hit = fast.goalHours !== null && hours >= fast.goalHours;
  const mood = MOODS.find((m) => m.v === fast.mood);
  const crossesDay = startOfDay(fast.start) !== startOfDay(end);
  return (
    <PressableScale onPress={() => router.push({ pathname: '/fast/[id]', params: { id: fast.id } })} scaleTo={0.98}>
      <Card style={{ paddingVertical: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <T weight="heavy" size={19}>
              {formatDuration(end - fast.start, { hours: hoursFormat })}
            </T>
            <T sub size={12.5} style={{ marginTop: 2 }}>
              {crossesDay ? `${relativeDay(fast.start, now)} ` : ''}
              {formatClock(fast.start, clock24)} → {fast.end ? `${crossesDay ? relativeDay(end, now) + ' ' : ''}${formatClock(end, clock24)}` : 'now'}
            </T>
          </View>
          {mood ? <T size={20} style={{ marginRight: 10 }}>{mood.e}</T> : null}
          <View style={{ alignItems: 'flex-end' }}>
            {fast.end === null ? (
              <T weight="bold" size={12} color={c.primary}>
                IN PROGRESS
              </T>
            ) : hit ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Icon name="check" size={13} color={c.success} strokeWidth={3} />
                <T weight="bold" size={12} color={c.success}>
                  GOAL
                </T>
              </View>
            ) : (
              <T weight="bold" size={12} sub>
                {fast.goalHours ? `${Math.round(pct * 100)}%` : 'FLEXI'}
              </T>
            )}
            <T faint size={11.5} style={{ marginTop: 2 }}>
              {fast.planName}
            </T>
          </View>
        </View>
        <View style={{ height: 5, borderRadius: 3, backgroundColor: c.track, marginTop: 10, overflow: 'hidden' }}>
          <View
            style={{
              height: 5,
              width: `${pct * 100}%`,
              borderRadius: 3,
              backgroundColor: hit ? c.success : gradientAt(c.gradient, pct * 0.6),
            }}
          />
        </View>
        {fast.note ? (
          <T sub size={12.5} style={{ marginTop: 8 }} numberOfLines={2}>
            📝 {fast.note}
          </T>
        ) : null}
      </Card>
    </PressableScale>
  );
}

