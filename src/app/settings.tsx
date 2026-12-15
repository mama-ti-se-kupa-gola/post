import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { AppState, Platform, Share, TextInput, View } from 'react-native';

import { PostLive, WidgetKind } from '../../modules/post-live';

import { DateTimeSheet } from '@/components/DateTimeSheet';
import { Icon } from '@/components/Icon';
import { Card, Chip, IconButton, PressableScale, Row, Screen, SectionTitle, Segmented, T, Toast, Toggle, useToast } from '@/components/ui';
import { requestNotificationPermission } from '@/lib/notify';
import { Settings, useStore } from '@/lib/store';
import { ACCENTS, AccentKey, FONTS, ThemeMode, useTheme } from '@/lib/theme';
import { dayName, formatClock } from '@/lib/time';
import { clamp, formatWater, haptic, ML_PER_OZ, parseNumber } from '@/lib/util';

export default function SettingsScreen() {
  const c = useTheme();
  const { state, dispatch, importState } = useStore();
  const s = state.settings;
  const toast = useToast();
  const [timeSheet, setTimeSheet] = useState(false);
  const [confirmReset, setConfirmReset] = useState(0);
  const [confirmImport, setConfirmImport] = useState(false);
  const [batteryOk, setBatteryOk] = useState(() => PostLive?.isIgnoringBatteryOptimizations() ?? true);
  useEffect(() => {
    if (!PostLive) return;
    const sub = AppState.addEventListener('change', (a) => {
      if (a === 'active' && PostLive) setBatteryOk(PostLive.isIgnoringBatteryOptimizations());
    });
    return () => sub.remove();
  }, []);

  const addWidget = (kind: WidgetKind) => {
    const ok = PostLive?.requestPinWidget(kind) ?? false;
    if (!ok) toast.show('Long-press your home screen → Widgets → Post');
  };

  const [cups, setCups] = useState(s.waterSizes.map((ml) => String(s.waterUnit === 'oz' ? Math.round(ml / ML_PER_OZ) : ml)));

  const set = (patch: Partial<Settings>) => dispatch({ type: 'settings', patch });

  /** Turn a notification setting on only if permission is granted. */
  const setNotify = async (patch: Partial<Settings>, turningOn: boolean) => {
    if (turningOn) {
      if (Platform.OS === 'web') return toast.show('Notifications need the phone app');
      const ok = await requestNotificationPermission();
      if (!ok) return toast.show('Allow notifications for Expo Go / Post in system settings');
    }
    set(patch);
    haptic(s, 'select');
  };

  const waterStep = s.waterUnit === 'oz' ? 8 * ML_PER_OZ : 250;

  const saveCups = (next: string[]) => {
    const vals = next.map((t, i) => {
      const v = parseNumber(t);
      if (v === null || v <= 0) return s.waterSizes[i];
      return Math.round(s.waterUnit === 'oz' ? v * ML_PER_OZ : v);
    }) as [number, number, number];
    set({ waterSizes: vals });
  };

  const exportData = async () => {
    const json = JSON.stringify(state);
    try {
      await Clipboard.setStringAsync(json);
      toast.show('Backup copied to clipboard');
      if (Platform.OS !== 'web') await Share.share({ message: json, title: 'Post backup' });
    } catch {
      toast.show('Could not export');
    }
  };

  const importData = async () => {
    if (!confirmImport) {
      setConfirmImport(true);
      return toast.show('Tap again to replace all data');
    }
    setConfirmImport(false);
    try {
      const text = await Clipboard.getStringAsync();
      const ok = importState(JSON.parse(text));
      toast.show(ok ? 'Backup restored ✓' : 'Clipboard does not contain a Post backup');
    } catch {
      toast.show('Copy a Post backup to the clipboard first');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen title="Settings" right={<IconButton name="close" size={38} onPress={() => router.back()} />}>
        <Card style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <LinearGradient
            colors={c.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="sparkle" size={22} color="#FFFFFF" fill />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <T weight="heavy" size={16}>
              Everything is unlocked
            </T>
            <T sub size={13}>
              Post is free. No ads, no account, no subscriptions. Your data stays on this phone.
            </T>
          </View>
        </Card>

        {/* Appearance */}
        <SectionTitle title="Appearance" icon="palette" />
        <Card>
          <T sub weight="semibold" size={13} style={{ marginBottom: 8 }}>
            Theme
          </T>
          <Segmented<ThemeMode>
            value={s.theme}
            onChange={(v) => set({ theme: v })}
            options={[
              { value: 'black', label: 'True Black' },
              { value: 'dark', label: 'Dark' },
              { value: 'light', label: 'Light' },
            ]}
          />
          <T sub weight="semibold" size={13} style={{ marginTop: 16, marginBottom: 10 }}>
            Accent colour
          </T>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {(Object.keys(ACCENTS) as AccentKey[]).map((k) => {
              const a = ACCENTS[k];
              const active = s.accent === k;
              return (
                <PressableScale
                  key={k}
                  onPress={() => {
                    set({ accent: k });
                    haptic(s, 'select');
                  }}
                  style={{ alignItems: 'center', gap: 6 }}>
                  <View style={{ padding: 3, borderRadius: 26, borderWidth: 2, borderColor: active ? c.text : 'transparent' }}>
                    <LinearGradient colors={a.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 40, height: 40, borderRadius: 20 }} />
                  </View>
                  <T size={11} weight={active ? 'bold' : 'semibold'} sub={!active}>
                    {a.name}
                  </T>
                </PressableScale>
              );
            })}
          </View>
        </Card>
        <Card style={{ marginTop: 10 }}>
          <T sub weight="semibold" size={13} style={{ marginBottom: 8 }}>
            Timer shows
          </T>
          <Segmented
            value={s.timerMode}
            onChange={(v) => set({ timerMode: v })}
            options={[
              { value: 'elapsed', label: 'Time fasted' },
              { value: 'remaining', label: 'Time left' },
            ]}
          />
          <T sub weight="semibold" size={13} style={{ marginTop: 16, marginBottom: 8 }}>
            Long times
          </T>
          <Segmented
            value={s.durationFormat}
            onChange={(v) => set({ durationFormat: v })}
            options={[
              { value: 'days', label: 'Days · 4d 4h' },
              { value: 'hours', label: 'Hours · 100h 12m' },
            ]}
          />
          <T faint size={12} style={{ marginTop: 10 }}>
            Also changes the live notification and widgets. Tip: tap the timer to switch what it shows, and hold it to switch days and hours.
          </T>
        </Card>
        <Card style={{ padding: 0, marginTop: 10, overflow: 'hidden' }}>
          <Row title="Show seconds" icon="timer" right={<Toggle value={s.showSeconds} onChange={(v) => set({ showSeconds: v })} />} />
          <Row title="24-hour clock" icon="clock" right={<Toggle value={s.clock24} onChange={(v) => set({ clock24: v })} />} />
          <Row title="Haptic feedback" icon="sparkle" subtitle="Gentle vibrations. Post never plays sounds." right={<Toggle value={s.haptics} onChange={(v) => set({ haptics: v })} />} last />
        </Card>

        {/* Units */}
        <SectionTitle title="Units" icon="layers" />
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <T weight="semibold" style={{ flex: 1 }}>
              Weight
            </T>
            <Segmented
              value={s.weightUnit}
              onChange={(v) => set({ weightUnit: v })}
              options={[
                { value: 'kg', label: 'kg' },
                { value: 'lb', label: 'lb' },
              ]}
              style={{ width: 140 }}
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}>
            <T weight="semibold" style={{ flex: 1 }}>
              Water
            </T>
            <Segmented
              value={s.waterUnit}
              onChange={(v) => {
                set({ waterUnit: v });
                setCups(s.waterSizes.map((ml) => String(v === 'oz' ? Math.round(ml / ML_PER_OZ) : ml)));
              }}
              options={[
                { value: 'ml', label: 'ml' },
                { value: 'oz', label: 'oz' },
              ]}
              style={{ width: 140 }}
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            <T weight="semibold" style={{ flex: 1 }}>
              Week starts on Monday
            </T>
            <Toggle value={s.weekStartsMonday} onChange={(v) => set({ weekStartsMonday: v })} />
          </View>
        </Card>

        {/* Water */}
        <SectionTitle title="Water" icon="drop" />
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T weight="semibold" style={{ flex: 1 }}>
              Daily goal
            </T>
            <IconButton name="minus" size={34} bg={c.card2} onPress={() => set({ waterGoalMl: clamp(s.waterGoalMl - waterStep, 250, 8000) })} />
            <T weight="heavy" size={16} center style={{ width: 86 }}>
              {formatWater(s.waterGoalMl, s.waterUnit, true)}
            </T>
            <IconButton name="plus" size={34} bg={c.card2} onPress={() => set({ waterGoalMl: clamp(s.waterGoalMl + waterStep, 250, 8000) })} />
          </View>
          <T sub weight="semibold" size={13} style={{ marginTop: 16, marginBottom: 8 }}>
            Quick-add sizes ({s.waterUnit})
          </T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {cups.map((v, i) => (
              <TextInput
                key={i}
                value={v}
                keyboardType="numeric"
                onChangeText={(t) => setCups((prev) => prev.map((p, k) => (k === i ? t : p)))}
                onEndEditing={() => saveCups(cups)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: c.card2,
                  color: c.text,
                  textAlign: 'center',
                  fontFamily: FONTS.bold,
                  fontSize: 15,
                }}
              />
            ))}
          </View>
        </Card>

        {/* Reminders */}
        <SectionTitle title="Reminders" icon="bell" />
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <Row
            title="Fast goal reached"
            subtitle="When your fasting goal is complete"
            right={<Toggle value={s.notifyEnd} onChange={(v) => setNotify({ notifyEnd: v }, v)} />}
          />
          <Row
            title="Stage milestones"
            subtitle="When you enter a new fasting stage"
            right={<Toggle value={s.notifyStages} onChange={(v) => setNotify({ notifyStages: v }, v)} />}
          />
          <Row
            title="Water reminders"
            subtitle={`Every ${s.waterIntervalH} hour${s.waterIntervalH === 1 ? '' : 's'}`}
            right={<Toggle value={s.notifyWater} onChange={(v) => setNotify({ notifyWater: v }, v)} />}
          />
          {s.notifyWater ? (
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 12 }}>
              {[1, 2, 3, 4].map((h) => (
                <Chip key={h} label={`${h}h`} active={s.waterIntervalH === h} onPress={() => set({ waterIntervalH: h })} />
              ))}
            </View>
          ) : null}
          <Row
            title="Live fasting notification"
            subtitle={
              PostLive
                ? 'A live timer that stays in your notifications while you fast'
                : 'Live in the installed app. In Expo Go it shows a simple notification.'
            }
            right={<Toggle value={s.ongoing} onChange={(v) => setNotify({ ongoing: v }, v)} />}
            last
          />
        </Card>
        <T faint size={12} style={{ marginTop: 8 }}>
          All notifications are silent.
        </T>
        {PostLive ? (
          <Card style={{ padding: 0, marginTop: 10, overflow: 'hidden' }}>
            <Row
              icon="sparkle"
              tint={batteryOk ? c.success : c.warning}
              title={batteryOk ? 'Battery: unrestricted ✓' : 'Allow updates in battery saver'}
              subtitle={
                batteryOk
                  ? 'The live notification and widgets can always refresh'
                  : 'Lets the notification and widgets refresh on time. Post never wakes your phone, so this does not drain battery.'
              }
              onPress={() => {
                if (!PostLive?.openBatterySettings()) toast.show('Open Settings → Apps → Post → Battery');
              }}
              last
            />
          </Card>
        ) : null}

        {/* Widgets */}
        <SectionTitle title="Widgets" icon="layers" />
        {PostLive ? (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <Row icon="plus" title="Add small widget" subtitle="2 × 2 · ring and timer" onPress={() => addWidget('small')} />
            <Row icon="plus" title="Add wide widget" subtitle="4 × 1 · timer, stage and progress" onPress={() => addWidget('wide')} />
            <Row icon="plus" title="Add large widget" subtitle="4 × 2 · ring, stage, start and goal" onPress={() => addWidget('large')} last />
          </Card>
        ) : (
          <Card>
            <T sub size={13.5}>
              Home screen widgets are available in the installed Android app (APK), not in Expo Go.
            </T>
          </Card>
        )}

        {/* Schedule */}
        <SectionTitle title="Scheduled fasts" icon="calendar" />
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <T weight="semibold">Fast on a schedule</T>
              <T sub size={12.5}>
                Get a reminder (and optionally auto-start) at a set time
              </T>
            </View>
            <Toggle
              value={s.schedule.enabled}
              onChange={(v) => setNotify({ schedule: { ...s.schedule, enabled: v }, lastAutoStart: Date.now() }, v)}
            />
          </View>
          {s.schedule.enabled ? (
            <>
              <PressableScale
                onPress={() => setTimeSheet(true)}
                scaleTo={0.98}
                style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card2, borderRadius: 14, padding: 14, marginTop: 14 }}>
                <Icon name="clock" size={18} color={c.sub} />
                <T weight="semibold" style={{ flex: 1, marginLeft: 10 }}>
                  Start time
                </T>
                <T weight="heavy" size={17}>
                  {formatClock(new Date(2020, 0, 1, s.schedule.hour, s.schedule.minute).getTime(), s.clock24)}
                </T>
              </PressableScale>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
                {Array.from({ length: 7 }, (_, i) => (s.weekStartsMonday ? (i + 1) % 7 : i)).map((d) => (
                  <PressableScale
                    key={d}
                    onPress={() => {
                      const days = [...s.schedule.days];
                      days[d] = !days[d];
                      set({ schedule: { ...s.schedule, days } });
                    }}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: s.schedule.days[d] ? c.primary : c.card2,
                    }}>
                    <T weight="bold" size={12} color={s.schedule.days[d] ? c.onPrimary : c.sub}>
                      {dayName(d).slice(0, 2)}
                    </T>
                  </PressableScale>
                ))}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
                <T weight="semibold" style={{ flex: 1 }}>
                  Start the fast automatically
                </T>
                <Toggle value={s.schedule.autoStart} onChange={(v) => set({ schedule: { ...s.schedule, autoStart: v }, lastAutoStart: Date.now() })} />
              </View>
            </>
          ) : null}
        </Card>

        {/* Data */}
        <SectionTitle title="Your data" icon="download" />
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <Row icon="share" title="Export backup" subtitle="Copies all data to the clipboard and opens Share" onPress={exportData} />
          <Row
            icon="download"
            title={confirmImport ? 'Tap again to restore' : 'Restore backup'}
            subtitle="Paste from a backup you copied earlier"
            onPress={importData}
          />
          <Row
            icon="trash"
            tint={c.danger}
            title={confirmReset === 0 ? 'Delete all data' : confirmReset === 1 ? 'Are you sure? Tap again' : 'Deleted'}
            subtitle="Fasts, water, weight and all other entries"
            onPress={() => {
              if (confirmReset === 0) return setConfirmReset(1);
              dispatch({ type: 'reset' });
              setConfirmReset(0);
              toast.show('All data deleted');
            }}
            last
          />
        </Card>

        <View style={{ alignItems: 'center', marginTop: 28 }}>
          <T weight="black" size={18} style={{ letterSpacing: 5 }}>
            POST
          </T>
          <T faint size={12} style={{ marginTop: 4 }} center>
            Version 1.1.0 · Free forever{'\n'}Post is a tracking tool and does not replace medical advice.
          </T>
        </View>
      </Screen>
      <Toast msg={toast.msg} />
      <DateTimeSheet
        visible={timeSheet}
        title="Scheduled start"
        timeOnly
        value={new Date().setHours(s.schedule.hour, s.schedule.minute, 0, 0)}
        onClose={() => setTimeSheet(false)}
        onSave={(ts) => {
          const d = new Date(ts);
          set({ schedule: { ...s.schedule, hour: d.getHours(), minute: d.getMinutes() }, lastAutoStart: Date.now() });
        }}
      />
    </View>
  );
}
