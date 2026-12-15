import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { Confetti } from '@/components/Confetti';
import { Icon } from '@/components/Icon';
import { Badge, Button, Card, FadeIn, IconButton, Screen, T } from '@/components/ui';
import { getProgram, programInfo, useStore } from '@/lib/store';
import { hexToRgba, useTheme } from '@/lib/theme';
import { addDays, formatDate, HOUR, startOfDay } from '@/lib/time';
import { haptic } from '@/lib/util';

export default function ProgramScreen() {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useStore();
  const [burst, setBurst] = useState(0);
  const program = getProgram(id);
  if (!program) {
    return (
      <Screen title="Program">
        <T sub>Program not found.</T>
      </Screen>
    );
  }
  const info = programInfo(state);
  const running = info?.program.id === program.id;
  const startedAt = running && state.program ? startOfDay(state.program.startedAt) : null;
  const cellW = (width - 40 - 32 - 6 * 6) / 7;

  const dayDone = (i: number) => {
    if (startedAt === null) return false;
    const day = addDays(startedAt, i);
    const next = addDays(day, 1);
    return state.fasts.some(
      (f) => f.end !== null && f.end >= day && f.end < next && (f.end - f.start) / HOUR >= program.days[i] - 0.01,
    );
  };

  const weeks: number[][] = [];
  for (let i = 0; i < program.days.length; i += 7) weeks.push(program.days.slice(i, i + 7).map((_, k) => i + k));

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen right={<IconButton name="close" size={38} onPress={() => router.back()} />} title=" ">
        <FadeIn>
          <LinearGradient
            colors={[hexToRgba(program.color, 0.35), hexToRgba(program.color, 0.05)]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ borderRadius: 24, padding: 20 }}>
            <T size={40}>{program.emoji}</T>
            <T weight="heavy" size={26} style={{ marginTop: 8 }}>
              {program.days.length}-Day {program.name}
            </T>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <Badge label={`${Math.round(program.days.length / 7)} weeks`} />
              <Badge label={program.level} />
            </View>
            <T sub size={14.5} style={{ marginTop: 12, lineHeight: 21 }}>
              {program.description}
            </T>
            <View style={{ marginTop: 12, gap: 8 }}>
              {program.highlights.map((h) => (
                <View key={h} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: c.success, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="check" size={12} color="#05140D" strokeWidth={3.2} />
                  </View>
                  <T size={14} weight="semibold">
                    {h}
                  </T>
                </View>
              ))}
            </View>
          </LinearGradient>
        </FadeIn>

        <FadeIn delay={80}>
          <T weight="bold" size={19} style={{ marginTop: 24, marginBottom: 10 }}>
            Schedule
          </T>
          <Card>
            {weeks.map((wk, wi) => (
              <View key={wi} style={{ marginBottom: wi === weeks.length - 1 ? 0 : 14 }}>
                <T sub weight="semibold" size={12.5} style={{ marginBottom: 6 }}>
                  Week {wi + 1}
                  {startedAt !== null ? ` · from ${formatDate(addDays(startedAt, wi * 7))}` : ''}
                </T>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {wk.map((dayIdx) => {
                    const isToday = running && info?.dayIndex === dayIdx;
                    const done = dayDone(dayIdx);
                    const past = running && info !== null && dayIdx < info.dayIndex;
                    return (
                      <View
                        key={dayIdx}
                        style={{
                          width: cellW,
                          paddingVertical: 8,
                          borderRadius: 12,
                          alignItems: 'center',
                          backgroundColor: done ? hexToRgba(c.success, 0.18) : isToday ? c.primarySoft : c.card2,
                          borderWidth: isToday ? 1.5 : 0,
                          borderColor: c.primary,
                          opacity: past && !done ? 0.55 : 1,
                        }}>
                        <T faint size={9.5} weight="bold">
                          D{dayIdx + 1}
                        </T>
                        <T weight="heavy" size={14} color={done ? c.success : c.text}>
                          {program.days[dayIdx]}h
                        </T>
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
          </Card>
        </FadeIn>

        <FadeIn delay={140}>
          {running ? (
            <>
              <Card style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <T size={22}>{info?.finished ? '🏆' : '📍'}</T>
                <T weight="semibold" size={14.5} style={{ flex: 1 }}>
                  {info?.finished
                    ? 'You finished this program. Amazing consistency!'
                    : `Day ${(info?.dayIndex ?? 0) + 1} of ${program.days.length}. Today's goal is ${info?.todayGoal}h.`}
                </T>
              </Card>
              <Button
                title="Restart from today"
                variant="soft"
                onPress={() => {
                  dispatch({ type: 'startProgram', id: program.id, start: Date.now() });
                  haptic(state.settings, 'medium');
                }}
                style={{ marginTop: 16 }}
              />
              <Button
                title="Stop program"
                variant="danger"
                small
                onPress={() => {
                  dispatch({ type: 'stopProgram' });
                  router.back();
                }}
                style={{ marginTop: 10 }}
              />
            </>
          ) : (
            <>
              <Button
                title="Start program today"
                icon="play"
                onPress={() => {
                  dispatch({ type: 'startProgram', id: program.id, start: Date.now() });
                  haptic(state.settings, 'success');
                  setBurst((b) => b + 1);
                  setTimeout(() => router.back(), 1200);
                }}
                style={{ marginTop: 20 }}
              />
              {state.program ? (
                <T faint size={12.5} center style={{ marginTop: 8 }}>
                  This replaces your current program.
                </T>
              ) : null}
            </>
          )}
        </FadeIn>
      </Screen>
      {burst > 0 ? <Confetti key={burst} /> : null}
    </View>
  );
}
