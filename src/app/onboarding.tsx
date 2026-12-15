import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LineChart } from '@/components/Charts';
import { Icon } from '@/components/Icon';
import { Ring } from '@/components/Ring';
import { Badge, Button, Card, FadeIn, PressableScale, Segmented, T } from '@/components/ui';
import { PROGRAMS } from '@/lib/data';
import { newEntry, Settings, useStore } from '@/lib/store';
import { FONTS, useTheme } from '@/lib/theme';
import { DAY, formatDate } from '@/lib/time';
import { displayToKg, haptic, parseNumber } from '@/lib/util';

type Goal = NonNullable<Settings['goal']>;
type Exp = NonNullable<Settings['experience']>;

const GOALS: { v: Goal; e: string; t: string; d: string }[] = [
  { v: 'weight', e: '⚖️', t: 'Lose weight', d: 'Burn fat without counting calories' },
  { v: 'focus', e: '🎯', t: 'Sharper focus', d: 'Fewer energy crashes during the day' },
  { v: 'energy', e: '⚡', t: 'More energy', d: 'Feel lighter and more awake' },
  { v: 'health', e: '💚', t: 'Better health', d: 'Build a sustainable daily rhythm' },
];

const EXPS: { v: Exp; e: string; t: string; d: string }[] = [
  { v: 'new', e: '🌱', t: "I'm new to fasting", d: 'Start gently and build up' },
  { v: 'some', e: '🙂', t: "I've tried it before", d: 'Comfortable with 14–16 hours' },
  { v: 'experienced', e: '💪', t: "I'm experienced", d: 'Ready for 18+ hour fasts' },
];

export default function Onboarding() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [exp, setExp] = useState<Exp | null>(null);
  const [unit, setUnit] = useState<'kg' | 'lb'>(state.settings.weightUnit);
  const [current, setCurrent] = useState('');
  const [target, setTarget] = useState('');

  const programId = exp === 'new' ? 'gentle-start' : exp === 'experienced' ? 'sharp-focus' : 'steady-burn';
  const program = PROGRAMS.find((p) => p.id === programId)!;
  const planId = exp === 'new' ? 'r14' : exp === 'experienced' ? 'r18' : 'r16';

  const cw = parseNumber(current);
  const tw = parseNumber(target);
  const hasWeights = cw !== null && cw > 20 && tw !== null && tw > 20 && tw < cw;
  const pace = unit === 'kg' ? 0.5 : 1; // per week, a commonly suggested sustainable pace
  const weeks = hasWeights ? Math.ceil((cw! - tw!) / pace) : 0;
  const now = Date.now();
  const reachDate = now + weeks * 7 * DAY;
  const projection = hasWeights
    ? Array.from({ length: 6 }, (_, i) => {
        const f = i / 5;
        // ease-out curve: faster early, slower later
        const eased = 1 - Math.pow(1 - f, 1.6);
        return { t: now + f * (reachDate - now), v: cw! - (cw! - tw!) * eased };
      })
    : [];

  const next = () => {
    haptic(state.settings, 'select');
    setStep((s) => s + 1);
  };

  const finish = (startProgram: boolean) => {
    const patch: Partial<Settings> = { onboarded: true, goal, experience: exp, weightUnit: unit };
    if (tw !== null && tw > 20) patch.goalWeightKg = displayToKg(tw, unit);
    dispatch({ type: 'settings', patch });
    if (cw !== null && cw > 20) {
      dispatch({ type: 'addEntry', entry: newEntry('weight', { kg: Math.round(displayToKg(cw, unit) * 100) / 100 }, Date.now()) });
    }
    dispatch({ type: 'setPlan', planId: startProgram ? planId : 'r16' });
    if (startProgram) dispatch({ type: 'startProgram', id: program.id, start: Date.now() });
    haptic(state.settings, 'success');
    router.replace('/');
  };

  const option = (selected: boolean, e: string, t: string, d: string, onPress: () => void) => (
    <PressableScale key={t} onPress={onPress} scaleTo={0.98}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          padding: 16,
          borderRadius: 20,
          backgroundColor: selected ? c.primarySoft : c.card,
          borderWidth: 2,
          borderColor: selected ? c.primary : 'transparent',
        }}>
        <T size={28}>{e}</T>
        <View style={{ flex: 1 }}>
          <T weight="bold" size={17}>
            {t}
          </T>
          <T sub size={13}>
            {d}
          </T>
        </View>
        {selected ? <Icon name="check" size={20} color={c.primary} strokeWidth={3} /> : null}
      </View>
    </PressableScale>
  );

  const inputStyle = {
    flex: 1,
    minWidth: 0,
    height: 60,
    borderRadius: 18,
    backgroundColor: c.card,
    color: c.text,
    fontFamily: FONTS.heavy,
    fontSize: 24,
    paddingHorizontal: 18,
  } as const;

  const dots = (
    <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 18 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <View
          key={i}
          style={{ width: i === step ? 22 : 7, height: 7, borderRadius: 4, backgroundColor: i <= step ? c.primary : c.card2 }}
        />
      ))}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 16, paddingHorizontal: 24, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled">
        {step > 0 ? dots : null}

        {step === 0 ? (
          <FadeIn key="s0" style={{ flex: 1, justifyContent: 'center' }}>
            <View style={{ alignItems: 'center', marginTop: 10 }}>
              <Ring size={Math.min(width - 80, 260)} progress={0.68} scaleHours={16} elapsedHours={11} active>
                <T size={30}>🔥</T>
                <T sub weight="semibold" size={13}>
                  Fasting for
                </T>
                <T weight="heavy" size={30}>
                  10h 53m
                </T>
              </Ring>
            </View>
            <T weight="black" size={38} center style={{ marginTop: 32, letterSpacing: 6 }}>
              POST
            </T>
            <T weight="heavy" size={24} center style={{ marginTop: 6 }}>
              Fasting, made easy.
            </T>
            <T sub size={15.5} center style={{ marginTop: 10, lineHeight: 22 }}>
              A simple, private fasting tracker.{'\n'}Every feature free. No ads. No account.
            </T>
            <View style={{ flex: 1 }} />
            <Button title="Get started" onPress={next} style={{ marginTop: 32 }} />
          </FadeIn>
        ) : null}

        {step === 1 ? (
          <FadeIn key="s1" style={{ flex: 1 }}>
            <T weight="heavy" size={28}>
              What’s your main goal?
            </T>
            <T sub size={15} style={{ marginTop: 6, marginBottom: 22 }}>
              We’ll suggest a plan that fits.
            </T>
            <View style={{ gap: 10 }}>{GOALS.map((g) => option(goal === g.v, g.e, g.t, g.d, () => setGoal(g.v)))}</View>
            <View style={{ flex: 1 }} />
            <Button title="Continue" onPress={next} disabled={!goal} style={{ marginTop: 28 }} />
          </FadeIn>
        ) : null}

        {step === 2 ? (
          <FadeIn key="s2" style={{ flex: 1 }}>
            <T weight="heavy" size={28}>
              How familiar are you with fasting?
            </T>
            <T sub size={15} style={{ marginTop: 6, marginBottom: 22 }}>
              Be honest. Starting easy works best.
            </T>
            <View style={{ gap: 10 }}>{EXPS.map((x) => option(exp === x.v, x.e, x.t, x.d, () => setExp(x.v)))}</View>
            <View style={{ flex: 1 }} />
            <Button title="Continue" onPress={next} disabled={!exp} style={{ marginTop: 28 }} />
          </FadeIn>
        ) : null}

        {step === 3 ? (
          <FadeIn key="s3" style={{ flex: 1 }}>
            <T weight="heavy" size={28}>
              Set a weight goal
            </T>
            <T sub size={15} style={{ marginTop: 6, marginBottom: 22 }}>
              Optional. You can change this any time.
            </T>
            <Segmented
              value={unit}
              onChange={setUnit}
              options={[
                { value: 'kg', label: 'Kilograms' },
                { value: 'lb', label: 'Pounds' },
              ]}
            />
            <T sub weight="semibold" size={13} style={{ marginTop: 22, marginBottom: 8 }}>
              CURRENT WEIGHT
            </T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <TextInput value={current} onChangeText={setCurrent} keyboardType="decimal-pad" placeholder="0.0" placeholderTextColor={c.faint} style={inputStyle} />
              <T weight="bold" size={18} sub>
                {unit}
              </T>
            </View>
            <T sub weight="semibold" size={13} style={{ marginTop: 18, marginBottom: 8 }}>
              GOAL WEIGHT
            </T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <TextInput value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="0.0" placeholderTextColor={c.faint} style={inputStyle} />
              <T weight="bold" size={18} sub>
                {unit}
              </T>
            </View>
            <View style={{ flex: 1 }} />
            <Button title={current || target ? 'Continue' : 'Skip'} variant={current || target ? 'primary' : 'soft'} onPress={next} style={{ marginTop: 28 }} />
          </FadeIn>
        ) : null}

        {step === 4 ? (
          <FadeIn key="s4" style={{ flex: 1 }}>
            <T weight="heavy" size={28} center>
              Your plan is ready
            </T>
            <T sub size={14.5} center style={{ marginTop: 4, marginBottom: 18 }}>
              Based on your goal and experience
            </T>
            <Card style={{ borderWidth: 1, borderColor: c.border }}>
              {hasWeights ? (
                <>
                  <LineChart points={projection} width={width - 48 - 32} height={160} color={c.success} format={(v) => v.toFixed(0)} unitLabel={unit} />
                  <T weight="heavy" size={16} color={c.success} center style={{ marginTop: 6 }}>
                    Reach {tw} {unit} around {formatDate(reachDate, reachDate - now > 300 * DAY)}
                  </T>
                  <T faint size={12} center style={{ marginTop: 2, marginBottom: 14 }}>
                    An estimate at about {pace} {unit}/week, a commonly suggested sustainable pace
                  </T>
                  <View style={{ height: 1, backgroundColor: c.border, marginBottom: 14 }} />
                </>
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <T size={26}>{program.emoji}</T>
                <View style={{ flex: 1 }}>
                  <T weight="heavy" size={19}>
                    {program.days.length}-Day {program.name}
                  </T>
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                    <Badge label={`${Math.round(program.days.length / 7)} weeks`} />
                    <Badge label={program.level} />
                  </View>
                </View>
              </View>
              <View style={{ marginTop: 14, gap: 8 }}>
                {program.highlights.map((h) => (
                  <View key={h} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c.success, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="check" size={11} color="#05140D" strokeWidth={3.4} />
                    </View>
                    <T size={14}>{h}</T>
                  </View>
                ))}
              </View>
            </Card>
            <View style={{ flex: 1 }} />
            <PressableScale onPress={() => finish(true)} style={{ marginTop: 24, borderRadius: 27, overflow: 'hidden' }}>
              <LinearGradient
                colors={[c.gradient[0], c.gradient[1]]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ height: 54, alignItems: 'center', justifyContent: 'center' }}>
                <T weight="bold" size={17} color="#FFFFFF">
                  I’m ready
                </T>
              </LinearGradient>
            </PressableScale>
            <Button title="I'll choose a plan myself" variant="ghost" small onPress={() => finish(false)} style={{ marginTop: 8 }} />
          </FadeIn>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
