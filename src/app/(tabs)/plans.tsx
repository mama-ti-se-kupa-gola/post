import { router } from 'expo-router';
import React from 'react';
import { useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Badge, Card, FadeIn, IconButton, PressableScale, Screen, SectionTitle, T, Toast, useToast } from '@/components/ui';
import { FLEXI, Plan, planLabel, PROGRAMS, QUICK_PLANS } from '@/lib/data';
import { findPlan, programInfo, useStore } from '@/lib/store';
import { hexToRgba, useTheme } from '@/lib/theme';
import { haptic } from '@/lib/util';

export default function PlansScreen() {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const toast = useToast();
  const current = findPlan(state, state.currentPlanId);
  const program = programInfo(state);
  const cell = (width - 40 - 3 * 8) / 4;

  const choose = (p: Plan) => {
    const hadProgram = !!state.program;
    dispatch({ type: 'setPlan', planId: p.id });
    haptic(state.settings, 'select');
    toast.show(`${hadProgram ? 'Program ended · ' : ''}Plan set to ${planLabel(p)}`);
  };

  const selectedId = state.program ? null : state.currentPlanId;

  const planCell = (p: Plan) => {
    const active = p.id === selectedId;
    return (
      <PressableScale
        key={p.id}
        onPress={() => choose(p)}
        style={{
          width: cell,
          paddingVertical: 12,
          paddingHorizontal: 10,
          borderRadius: 16,
          backgroundColor: active ? c.primarySoft : c.card,
          borderWidth: 1.5,
          borderColor: active ? c.primary : 'transparent',
        }}>
        <T weight="heavy" size={17}>
          {p.name}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 }}>
          <Icon name="hourglass" size={11} color={c.primary} strokeWidth={2.4} />
          <T sub size={11.5} weight="semibold">
            {p.fastHours}h fast
          </T>
        </View>
        {p.fastHours !== null && p.fastHours < 24 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <Icon name="fork" size={11} color={c.sub} strokeWidth={2.4} />
            <T sub size={11.5} weight="semibold">
              {24 - p.fastHours}h eat
            </T>
          </View>
        ) : null}
        {p.id === 'r23' ? (
          <T size={10} weight="bold" color={c.primary} style={{ marginTop: 3 }}>
            OMAD
          </T>
        ) : null}
      </PressableScale>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen title="Plans">
        {/* Current plan */}
        <FadeIn>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: c.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="check" size={18} color={c.primary} strokeWidth={2.6} />
            </View>
            <View style={{ flex: 1 }}>
              <T sub size={12.5} weight="semibold">
                {program ? 'Current program' : 'Current plan'}
              </T>
              <T weight="heavy" size={19}>
                {program ? `${program.program.emoji} ${program.program.name}` : planLabel(current)}
              </T>
              {program ? (
                <T sub size={12.5}>
                  {program.finished
                    ? 'Completed'
                    : `Day ${program.dayIndex + 1} of ${program.program.days.length} · ${program.todayGoal}h today`}
                </T>
              ) : null}
            </View>
            <IconButton
              name="pencil"
              size={38}
              bg={c.card2}
              color={c.sub}
              onPress={() =>
                program
                  ? router.push({ pathname: '/program/[id]', params: { id: program.program.id } })
                  : router.push(current.level === 'custom' && current.id !== 'flexi' ? { pathname: '/custom-plan', params: { id: current.id } } : '/custom-plan')
              }
            />
          </Card>
        </FadeIn>

        {/* Templates */}
        <FadeIn delay={60}>
          <SectionTitle title="My Templates" icon="bookmark" action="New" onAction={() => router.push('/custom-plan')} />
          {state.customPlans.length === 0 ? (
            <PressableScale onPress={() => router.push('/custom-plan')} scaleTo={0.98}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  padding: 14,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderStyle: 'dashed',
                  borderColor: c.border,
                }}>
                <Icon name="plus" size={16} color={c.sub} />
                <T sub size={13.5}>
                  Create a custom plan to save it here
                </T>
              </View>
            </PressableScale>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {state.customPlans.map((p) => {
                const active = p.id === selectedId;
                return (
                  <PressableScale
                    key={p.id}
                    onPress={() => choose(p)}
                    onLongPress={() => router.push({ pathname: '/custom-plan', params: { id: p.id } })}
                    style={{
                      paddingVertical: 12,
                      paddingHorizontal: 14,
                      borderRadius: 16,
                      backgroundColor: active ? c.primarySoft : c.card,
                      borderWidth: 1.5,
                      borderColor: active ? c.primary : 'transparent',
                      minWidth: cell,
                    }}>
                    <T weight="heavy" size={16}>
                      {p.name}
                    </T>
                    <T sub size={11.5} weight="semibold" style={{ marginTop: 3 }}>
                      {p.fastHours}h fast
                    </T>
                  </PressableScale>
                );
              })}
            </View>
          )}
          {state.customPlans.length > 0 ? (
            <T faint size={11.5} style={{ marginTop: 8 }}>
              Long-press a template to edit or delete it.
            </T>
          ) : null}
        </FadeIn>

        {/* Programs */}
        <FadeIn delay={120}>
          <SectionTitle title="Programs" icon="calendar" />
          <View style={{ gap: 8 }}>
            {PROGRAMS.map((p) => {
              const running = state.program?.id === p.id;
              return (
                <PressableScale
                  key={p.id}
                  scaleTo={0.98}
                  onPress={() => router.push({ pathname: '/program/[id]', params: { id: p.id } })}>
                  <Card
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      paddingVertical: 14,
                      borderWidth: running ? 1.5 : 0,
                      borderColor: c.primary,
                    }}>
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        backgroundColor: hexToRgba(p.color, 0.16),
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <T size={17}>{p.emoji}</T>
                    </View>
                    <View style={{ flex: 1 }}>
                      <T weight="bold" size={16}>
                        {p.days.length}-Day {p.name}
                      </T>
                      <T sub size={12.5}>
                        {running ? 'In progress' : `${Math.round(p.days.length / 7)} weeks · ${Math.min(...p.days)}–${Math.max(...p.days)}h fasts`}
                      </T>
                    </View>
                    <Badge label={p.level} />
                  </Card>
                </PressableScale>
              );
            })}
          </View>
        </FadeIn>

        {/* Quick plans */}
        <FadeIn delay={180}>
          <SectionTitle title="Quick Plans" icon="clock" />
          <PressableScale onPress={() => choose(FLEXI)} scaleTo={0.98}>
            <Card
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                borderWidth: 1.5,
                borderColor: selectedId === 'flexi' ? c.primary : 'transparent',
                backgroundColor: selectedId === 'flexi' ? c.primarySoft : c.card,
              }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: c.card2,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Icon name="infinity" size={20} color={c.sub} />
              </View>
              <View style={{ flex: 1 }}>
                <T weight="bold" size={16}>
                  Flexi
                </T>
                <T sub size={13}>
                  Fast as long as you want
                </T>
              </View>
              <Icon name="play" size={16} color={c.primary} />
            </Card>
          </PressableScale>

          {QUICK_PLANS.map((g) => (
            <View key={g.title}>
              <T sub weight="semibold" size={13.5} style={{ marginTop: 18, marginBottom: 8 }}>
                {g.title}
              </T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{g.plans.map(planCell)}</View>
            </View>
          ))}
          <T faint size={12} style={{ marginTop: 16, lineHeight: 17 }}>
            Every plan and program is free. Longer fasts are not right for everyone. If you are pregnant, diabetic, under 18, have a
            history of eating disorders or take medication, talk to a doctor first.
          </T>
        </FadeIn>
      </Screen>
      <Toast msg={toast.msg} />
    </View>
  );
}
