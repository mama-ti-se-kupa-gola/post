import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Confetti } from '@/components/Confetti';
import { DateTimeSheet } from '@/components/DateTimeSheet';
import { Icon } from '@/components/Icon';
import { Ring } from '@/components/Ring';
import { Badge, Button, Card, FadeIn, IconButton, PressableScale, Sheet, T, Toast, useToast } from '@/components/ui';
import { MOODS, nextStage, stageAt } from '@/lib/data';
import { activeFast, findPlan, nextFastGoal, programInfo, useStore } from '@/lib/store';
import { hexToRgba, useTheme } from '@/lib/theme';
import { formatClock, formatDuration, formatShortDuration, HOUR, relativeDay, secondsPart, startOfDay } from '@/lib/time';
import { formatWater, haptic, useNow } from '@/lib/util';

const EAT_COLORS: [string, string, string] = ['#34D399', '#22C55E', '#14B8A6'];

function flexiScale(hours: number) {
  if (hours < 24) return 24;
  return Math.ceil((hours + 0.001) / 24) * 24;
}

export default function FastScreen() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const s = state.settings;
  const now = useNow(1000);
  const toast = useToast();

  const fast = activeFast(state);
  const mode = s.timerMode;
  const hrs = s.durationFormat === 'hours';
  const [editStart, setEditStart] = useState(false);
  const [pendingStart, setPendingStart] = useState<number | null>(null);
  const [endSheet, setEndSheet] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  const ringSize = Math.min(width - 40, 330);
  const elapsed = fast ? now - fast.start : 0;
  const elapsedH = elapsed / HOUR;
  const goalH = fast?.goalHours ?? null;
  const reached = fast !== null && goalH !== null && elapsedH >= goalH;

  // Celebrate when the goal is reached while the app is open.
  const prevReached = useRef(reached);
  useEffect(() => {
    if (reached && !prevReached.current && fast && now - (fast.start + (goalH ?? 0) * HOUR) < 5000) {
      setConfettiKey((k) => k + 1);
      haptic(s, 'success');
    }
    prevReached.current = reached;
  }, [reached, fast, goalH, now, s]);

  const lastDone = state.fasts.find((f) => f.end !== null) ?? null;
  const upcoming = nextFastGoal(state, now);
  const plan = findPlan(state, state.currentPlanId);
  const program = programInfo(state, now);

  // Ring values
  let progress = 0;
  let scaleH: number | null = null;
  let ringColors: [string, string, string] | undefined;
  if (fast) {
    scaleH = goalH ?? flexiScale(elapsedH);
    progress = elapsedH / scaleH;
  } else if (lastDone && upcoming.goalHours !== null && upcoming.goalHours < 24) {
    const eatH = 24 - upcoming.goalHours;
    progress = Math.min(1, (now - (lastDone.end ?? now)) / (eatH * HOUR));
    ringColors = EAT_COLORS;
  }

  const stage = stageAt(elapsedH);
  const next = nextStage(elapsedH);

  const startFast = () => {
    const start = pendingStart ?? now;
    dispatch({ type: 'startFast', start: Math.min(start, now) });
    setPendingStart(null);
    haptic(s, 'medium');
    toast.show('Fast started');
  };

  // Water today
  const dayStart = startOfDay(now);
  const todayWater = state.water.filter((w) => w.t >= dayStart);
  const waterTotal = todayWater.reduce((a, w) => a + w.ml, 0);
  const waterPct = Math.min(1, waterTotal / Math.max(1, s.waterGoalMl));
  const waterAnim = useRef(new Animated.Value(waterPct)).current;
  useEffect(() => {
    Animated.timing(waterAnim, { toValue: waterPct, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [waterPct, waterAnim]);

  const startTs = fast ? fast.start : (pendingStart ?? now);
  const endGoal = fast ? goalH : upcoming.goalHours;
  const endTs = endGoal !== null ? startTs + endGoal * HOUR : null;

  const pillLabel = fast
    ? fast.planName
    : program && program.todayGoal !== null
      ? `${program.program.name} · Day ${program.dayIndex + 1}`
      : plan.fastHours === null
        ? 'Flexi'
        : plan.name;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 6, paddingHorizontal: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 44 }}>
          <IconButton name="gear" onPress={() => router.push('/settings')} size={40} bg={c.card} color={c.sub} />
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            <T weight="black" size={21} style={{ letterSpacing: 5 }}>
              PO
            </T>
            <T weight="regular" size={21} color={c.sub} style={{ letterSpacing: 5 }}>
              ST
            </T>
          </View>
          <IconButton name="sparkle" onPress={() => router.push('/stages')} size={40} bg={c.card} color={c.sub} />
        </View>

        <View style={{ alignItems: 'flex-end', marginTop: 10 }}>
          <PressableScale
            onPress={() => router.push('/plans')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 14,
              paddingVertical: 7,
              borderRadius: 12,
              backgroundColor: c.primarySoft,
            }}>
            <T weight="bold" size={14} color={c.primary}>
              {pillLabel}
            </T>
            <Icon name="chevronDown" size={13} color={c.primary} strokeWidth={2.6} />
          </PressableScale>
        </View>

        {/* Ring */}
        <FadeIn style={{ alignItems: 'center', marginTop: 6 }}>
          <Ring
            size={ringSize}
            progress={progress}
            scaleHours={fast ? scaleH : null}
            elapsedHours={elapsedH}
            active={!!fast}
            colors={ringColors}
            onPressStage={(st) => router.push({ pathname: '/stages', params: { focus: st.id } })}>
            <Pressable
              onPress={() => {
                if (fast && goalH !== null) {
                  dispatch({ type: 'settings', patch: { timerMode: mode === 'elapsed' ? 'remaining' : 'elapsed' } });
                  haptic(s, 'select');
                }
              }}
              onLongPress={() => {
                const next = hrs ? 'days' : 'hours';
                dispatch({ type: 'settings', patch: { durationFormat: next } });
                haptic(s, 'medium');
                toast.show(next === 'hours' ? 'Showing hours (e.g. 100h 12m)' : 'Showing days (e.g. 4d 4h)');
              }}
              delayLongPress={450}
              style={{ alignItems: 'center' }}>
              {fast ? (
                <>
                  <T size={30} style={{ marginBottom: 4 }}>
                    {reached ? '🎉' : stage.emoji}
                  </T>
                  <T sub weight="semibold" size={14}>
                    {reached ? 'Goal reached!' : mode === 'elapsed' || goalH === null ? 'Fasting for' : 'Remaining'}
                  </T>
                  <T weight="heavy" size={ringSize * 0.13} style={{ marginTop: 2, fontVariant: ['tabular-nums'] }}>
                    {formatDuration(
                      mode === 'remaining' && goalH !== null && !reached ? goalH * HOUR - elapsed : elapsed,
                      { hours: hrs },
                    )}
                  </T>
                  {s.showSeconds ? (
                    <T sub weight="bold" size={15} style={{ fontVariant: ['tabular-nums'] }}>
                      {secondsPart(mode === 'remaining' && goalH !== null && !reached ? goalH * HOUR - elapsed : elapsed)}
                    </T>
                  ) : null}
                  {goalH !== null ? (
                    <T faint weight="semibold" size={13} style={{ marginTop: 10 }}>
                      {reached
                        ? `+${formatShortDuration(elapsed - goalH * HOUR, hrs)} past goal`
                        : `${Math.floor((elapsedH / goalH) * 100)}% · tap to switch`}
                    </T>
                  ) : (
                    <T faint weight="semibold" size={13} style={{ marginTop: 10 }}>
                      Flexi · no time cap
                    </T>
                  )}
                </>
              ) : (
                <>
                  <T size={30} style={{ marginBottom: 4 }}>
                    {lastDone ? '🍴' : '✨'}
                  </T>
                  <T sub weight="semibold" size={14}>
                    {lastDone ? 'Eating window' : 'Ready when you are'}
                  </T>
                  <T weight="heavy" size={ringSize * (lastDone ? 0.115 : 0.09)} style={{ marginTop: 2 }} center>
                    {lastDone ? formatDuration(now - (lastDone.end ?? now), { hours: hrs }) : 'Start a fast'}
                  </T>
                  <T faint weight="semibold" size={13} style={{ marginTop: 10 }} center>
                    {lastDone ? 'since your last fast' : upcoming.goalHours ? `${upcoming.goalHours} hour goal` : 'Flexi · no time cap'}
                  </T>
                </>
              )}
            </Pressable>
          </Ring>
        </FadeIn>

        {/* Main action */}
        <FadeIn delay={80}>
          {fast ? (
            <Button
              title={reached ? 'Finish Fast' : 'End Fast'}
              icon="stop"
              variant={reached ? 'gradient' : 'primary'}
              onPress={() => {
                haptic(s, 'light');
                setEndSheet(true);
              }}
              style={{ marginTop: 18 }}
            />
          ) : (
            <Button title="Start Fast" icon="play" onPress={startFast} style={{ marginTop: 18 }} />
          )}

          <View style={{ flexDirection: 'row', marginTop: 16, paddingHorizontal: 4 }}>
            <Pressable onPress={() => setEditStart(true)} style={{ flex: 1 }} hitSlop={6}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <T faint weight="semibold" size={12}>
                  {fast ? 'STARTED' : 'START'}
                </T>
                <Icon name="pencil" size={11} color={c.faint} />
              </View>
              <T weight="bold" size={15} style={{ marginTop: 3 }}>
                {!fast && pendingStart === null ? 'Now' : relativeDay(startTs, now)}
              </T>
              <T sub weight="semibold" size={14}>
                {formatClock(startTs, s.clock24)}
              </T>
            </Pressable>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <T faint weight="semibold" size={12}>
                GOAL
              </T>
              <T weight="bold" size={15} style={{ marginTop: 3 }}>
                {endTs !== null ? relativeDay(endTs, now) : 'Open-ended'}
              </T>
              <T sub weight="semibold" size={14}>
                {endTs !== null ? formatClock(endTs, s.clock24) : 'Stop any time'}
              </T>
            </View>
          </View>
        </FadeIn>

        {/* Stage card */}
        {fast ? (
          <FadeIn delay={140}>
            <PressableScale onPress={() => router.push({ pathname: '/stages', params: { focus: stage.id } })} scaleTo={0.98}>
              <Card style={{ marginTop: 22, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 26,
                    backgroundColor: hexToRgba(stage.color, 0.16),
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <T size={24}>{stage.emoji}</T>
                </View>
                <View style={{ flex: 1 }}>
                  <T faint weight="semibold" size={12}>
                    CURRENT STAGE
                  </T>
                  <T weight="bold" size={17} style={{ marginTop: 1 }}>
                    {stage.name}
                  </T>
                  <T sub size={13} style={{ marginTop: 2 }}>
                    {next ? `${next.emoji} ${next.name} in ${formatShortDuration(next.startH * HOUR - elapsed, hrs)}` : stage.summary}
                  </T>
                </View>
                <Icon name="chevronRight" size={16} color={c.faint} />
              </Card>
            </PressableScale>
          </FadeIn>
        ) : lastDone ? (
          <FadeIn delay={140}>
            <PressableScale onPress={() => router.push({ pathname: '/fast/[id]', params: { id: lastDone.id } })} scaleTo={0.98}>
              <Card style={{ marginTop: 22, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 26,
                    backgroundColor: c.primarySoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <T size={24}>
                    {lastDone.goalHours !== null && (lastDone.end! - lastDone.start) / HOUR >= lastDone.goalHours ? '🏆' : '⏱️'}
                  </T>
                </View>
                <View style={{ flex: 1 }}>
                  <T faint weight="semibold" size={12}>
                    LAST FAST
                  </T>
                  <T weight="bold" size={17} style={{ marginTop: 1 }}>
                    {formatDuration(lastDone.end! - lastDone.start, { hours: hrs })}
                  </T>
                  <T sub size={13} style={{ marginTop: 2 }}>
                    {relativeDay(lastDone.end!, now)} · {lastDone.planName}
                  </T>
                </View>
                <Icon name="chevronRight" size={16} color={c.faint} />
              </Card>
            </PressableScale>
          </FadeIn>
        ) : null}

        {/* Program progress */}
        {program ? (
          <FadeIn delay={170}>
            <PressableScale onPress={() => router.push({ pathname: '/program/[id]', params: { id: program.program.id } })} scaleTo={0.98}>
              <Card style={{ marginTop: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <T size={20}>{program.program.emoji}</T>
                  <View style={{ flex: 1 }}>
                    <T weight="bold" size={15}>
                      {program.program.name}
                    </T>
                    <T sub size={12.5}>
                      {program.finished
                        ? 'Program complete! 🎉'
                        : `Day ${program.dayIndex + 1} of ${program.program.days.length} · ${program.todayGoal}h goal today`}
                    </T>
                  </View>
                  <Badge label={program.program.level} />
                </View>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: c.track, marginTop: 12, overflow: 'hidden' }}>
                  <LinearGradient
                    colors={[c.gradient[0], c.gradient[1]]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{
                      height: 6,
                      width: `${Math.min(100, ((program.dayIndex + (program.finished ? 0 : 1)) / program.program.days.length) * 100)}%`,
                    }}
                  />
                </View>
              </Card>
            </PressableScale>
          </FadeIn>
        ) : null}

        {/* Water */}
        <FadeIn delay={200}>
          <Card style={{ marginTop: 12 }}>
            <Pressable onPress={() => router.push('/water')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="drop" size={15} color={c.water} fill />
              <T sub weight="semibold" size={14} style={{ flex: 1 }}>
                Water
              </T>
              <T faint size={12}>
                {todayWater.length ? `Last: ${formatClock(todayWater[0].t, s.clock24)}` : 'No water yet today'}
              </T>
              <Icon name="chevronRight" size={14} color={c.faint} />
            </Pressable>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 8 }}>
              <T weight="heavy" size={26}>
                {formatWater(waterTotal, s.waterUnit, true)}
              </T>
              <T sub weight="semibold" size={14}>
                {'  '}/ {formatWater(s.waterGoalMl, s.waterUnit, true)}
              </T>
              {waterPct >= 1 ? (
                <T weight="bold" size={13} color={c.success} style={{ marginLeft: 'auto' }}>
                  Goal met ✓
                </T>
              ) : null}
            </View>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: c.track, marginTop: 10, overflow: 'hidden' }}>
              <Animated.View
                style={{
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: c.water,
                  width: waterAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                }}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              {s.waterSizes.map((ml, i) => (
                <PressableScale
                  key={i}
                  onPress={() => {
                    dispatch({ type: 'addWater', ml, t: Date.now() });
                    haptic(s, 'light');
                    toast.show(`+${formatWater(ml, s.waterUnit)} 💧`);
                  }}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    height: 42,
                    borderRadius: 21,
                    borderWidth: 1,
                    borderColor: hexToRgba(c.water, 0.35),
                    backgroundColor: hexToRgba(c.water, 0.08),
                  }}>
                  <Icon name="plus" size={14} color={c.water} strokeWidth={2.6} />
                  <T weight="bold" size={13.5}>
                    {formatWater(ml, s.waterUnit)}
                  </T>
                </PressableScale>
              ))}
            </View>
          </Card>
        </FadeIn>
      </ScrollView>

      {confettiKey > 0 ? <Confetti key={confettiKey} /> : null}
      <Toast msg={toast.msg} />

      <DateTimeSheet
        visible={editStart}
        title={fast ? 'Edit start time' : 'Start time'}
        value={startTs}
        max={Date.now()}
        min={!fast && lastDone?.end ? lastDone.end : fast ? (state.fasts.find((f) => f.end !== null && f.start < fast.start)?.end ?? undefined) : undefined}
        onClose={() => setEditStart(false)}
        onSave={(ts) => {
          if (fast) {
            dispatch({ type: 'updateActive', start: ts });
            toast.show('Start time updated');
          } else {
            setPendingStart(ts);
          }
        }}
      />

      {fast ? (
        <EndFastSheet
          visible={endSheet}
          onClose={() => setEndSheet(false)}
          start={fast.start}
          goalHours={goalH}
          onEnd={(end, mood) => {
            const hit = goalH !== null && (end - fast.start) / HOUR >= goalH;
            dispatch({ type: 'stopFast', end, mood });
            setEndSheet(false);
            if (hit) {
              setConfettiKey((k) => k + 1);
              haptic(s, 'success');
              toast.show('Fast complete! 🎉');
            } else {
              haptic(s, 'medium');
              toast.show('Fast saved');
            }
          }}
          onDiscard={() => {
            dispatch({ type: 'deleteFast', id: fast.id });
            setEndSheet(false);
            toast.show('Fast discarded');
          }}
        />
      ) : null}
    </View>
  );
}

function EndFastSheet({
  visible,
  onClose,
  start,
  goalHours,
  onEnd,
  onDiscard,
}: {
  visible: boolean;
  onClose: () => void;
  start: number;
  goalHours: number | null;
  onEnd: (end: number, mood?: number) => void;
  onDiscard: () => void;
}) {
  const c = useTheme();
  const { state } = useStore();
  const [end, setEnd] = useState(Date.now());
  const [mood, setMood] = useState<number | undefined>(undefined);
  const [editEnd, setEditEnd] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (visible) {
      setEnd(Date.now());
      setMood(undefined);
      setConfirmDiscard(false);
    }
  }, [visible]);

  const dur = end - start;
  const hit = goalHours !== null && dur / HOUR >= goalHours;
  const hrs = state.settings.durationFormat === 'hours';

  return (
    <>
      <Sheet visible={visible && !editEnd} onClose={onClose} title={hit ? 'Great job! 🎉' : 'End your fast?'}>
        <View style={{ alignItems: 'center', paddingVertical: 8 }}>
          <T sub weight="semibold">
            You fasted for
          </T>
          <T weight="heavy" size={40} style={{ marginTop: 2 }}>
            {formatDuration(dur, { hours: hrs })}
          </T>
          <T sub size={14} style={{ marginTop: 4 }} center>
            {goalHours === null
              ? 'Flexi fast'
              : hit
                ? `Goal of ${goalHours}h reached`
                : `${formatShortDuration(goalHours * HOUR - dur, hrs)} short of your ${goalHours}h goal. That still counts!`}
          </T>
        </View>

        <Pressable
          onPress={() => setEditEnd(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: c.card2,
            borderRadius: 16,
            padding: 14,
            marginTop: 14,
          }}>
          <Icon name="clock" size={18} color={c.sub} />
          <T weight="semibold" style={{ flex: 1, marginLeft: 10 }}>
            Ended
          </T>
          <T weight="bold">
            {relativeDay(end)}, {formatClock(end, state.settings.clock24)}
          </T>
          <Icon name="chevronRight" size={14} color={c.faint} />
        </Pressable>

        <T sub weight="semibold" size={13} style={{ marginTop: 18, marginBottom: 10 }}>
          HOW DO YOU FEEL?
        </T>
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

        <Button title="Save & End Fast" onPress={() => onEnd(end, mood)} style={{ marginTop: 22 }} />
        <Button
          title={confirmDiscard ? 'Tap again to delete this fast' : 'Discard fast'}
          variant="danger"
          small
          onPress={() => (confirmDiscard ? onDiscard() : setConfirmDiscard(true))}
          style={{ marginTop: 10 }}
        />
      </Sheet>
      <DateTimeSheet
        visible={editEnd}
        title="End time"
        value={end}
        min={start + 60_000}
        max={Date.now()}
        onClose={() => setEditEnd(false)}
        onSave={setEnd}
      />
    </>
  );
}
