import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { LayoutAnimation, Pressable, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { FadeIn, IconButton, Screen, T } from '@/components/ui';
import { STAGES, stageAt } from '@/lib/data';
import { activeFast, useStore } from '@/lib/store';
import { hexToRgba, useTheme } from '@/lib/theme';
import { formatShortDuration, HOUR } from '@/lib/time';
import { useNow } from '@/lib/util';

export default function StagesScreen() {
  const c = useTheme();
  const params = useLocalSearchParams<{ focus?: string }>();
  const { state } = useStore();
  const now = useNow(15_000);
  const fast = activeFast(state);
  const elapsedH = fast ? (now - fast.start) / HOUR : -1;
  const current = fast ? stageAt(elapsedH) : null;
  const [open, setOpen] = useState<string | null>(params.focus ?? current?.id ?? null);

  return (
    <Screen
      title="Fasting Stages"
      right={<IconButton name="close" onPress={() => router.back()} size={38} />}>
      <T sub size={14} style={{ marginTop: 2, marginBottom: 18, lineHeight: 20 }}>
        What may be happening in your body, hour by hour. Tap a stage for practical tips. Timings vary from person to person.
      </T>

      {STAGES.map((st, i) => {
        const reached = fast !== null && elapsedH >= st.startH;
        const isCurrent = current?.id === st.id;
        const isOpen = open === st.id;
        const last = i === STAGES.length - 1;
        return (
          <FadeIn key={st.id} delay={i * 50}>
            <View style={{ flexDirection: 'row' }}>
              {/* Timeline column */}
              <View style={{ width: 64, alignItems: 'center' }}>
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: reached ? hexToRgba(st.color, 0.2) : c.card,
                    borderWidth: isCurrent ? 2.5 : 0,
                    borderColor: st.color,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <T size={24} style={{ opacity: fast && !reached ? 0.5 : 1 }}>
                    {st.emoji}
                  </T>
                </View>
                {!last ? (
                  <View style={{ width: 4, flex: 1, minHeight: 18, backgroundColor: reached && elapsedH >= STAGES[i + 1].startH ? hexToRgba(st.color, 0.6) : c.card, borderRadius: 2 }} />
                ) : null}
              </View>

              {/* Content */}
              <Pressable
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setOpen(isOpen ? null : st.id);
                }}
                style={{ flex: 1, marginLeft: 12, paddingBottom: 22 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56 }}>
                  <View style={{ flex: 1 }}>
                    <T weight="heavy" size={18}>
                      {st.name}
                    </T>
                    <T sub size={13} weight="semibold">
                      {st.endH ? `${st.startH}–${st.endH} hours` : `${st.startH}+ hours`}
                      {isCurrent ? '  ·  You are here' : ''}
                      {fast && !reached ? `  ·  in ${formatShortDuration((st.startH - elapsedH) * HOUR, state.settings.durationFormat === 'hours')}` : ''}
                    </T>
                  </View>
                  <View style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}>
                    <Icon name="chevronDown" size={16} color={c.faint} />
                  </View>
                </View>
                {isOpen ? (
                  <View style={{ backgroundColor: c.card, borderRadius: 18, padding: 16, marginTop: 8 }}>
                    <T weight="bold" size={15}>
                      {st.summary}
                    </T>
                    <T sub size={14} style={{ marginTop: 8, lineHeight: 20 }}>
                      {st.happening}
                    </T>
                    <T weight="bold" size={13} color={st.color} style={{ marginTop: 14 }}>
                      HOW IT MAY FEEL
                    </T>
                    <T sub size={14} style={{ marginTop: 4, lineHeight: 20 }}>
                      {st.feel}
                    </T>
                    <T weight="bold" size={13} color={st.color} style={{ marginTop: 14 }}>
                      TIPS
                    </T>
                    {st.tips.map((tip, k) => (
                      <View key={k} style={{ flexDirection: 'row', marginTop: 6, gap: 8 }}>
                        <T sub size={14}>
                          •
                        </T>
                        <T sub size={14} style={{ flex: 1, lineHeight: 20 }}>
                          {tip}
                        </T>
                      </View>
                    ))}
                  </View>
                ) : null}
              </Pressable>
            </View>
          </FadeIn>
        );
      })}

      <View style={{ backgroundColor: c.card, borderRadius: 18, padding: 16, marginTop: 4 }}>
        <T weight="bold" size={15}>
          What breaks a fast?
        </T>
        <T sub size={14} style={{ marginTop: 6, lineHeight: 20 }}>
          Water, sparkling water, black coffee and plain tea are generally fine. Anything with calories, such as milk, juice, sugar or
          a single bite of food, technically ends a fast. One slip does not undo your progress, so just start your next fast.
        </T>
        <T faint size={12} style={{ marginTop: 12, lineHeight: 17 }}>
          This is general information, not medical advice. Talk to a doctor before longer fasts or if you have a health condition.
        </T>
      </View>
    </Screen>
  );
}
