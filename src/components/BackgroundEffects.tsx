import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { buildLivePayload, liveAvailable, syncLive } from '@/lib/live';
import { syncNotifications } from '@/lib/notify';
import { activeFast, nextFastGoal, State, useStore } from '@/lib/store';
import { HOUR } from '@/lib/time';

/** Most recent scheduled start time at or before `now`, looking back up to 7 days. */
export function lastScheduledStart(state: State, now: number): number | null {
  const s = state.settings.schedule;
  if (!s.enabled || !s.days.some(Boolean)) return null;
  for (let back = 0; back <= 7; back++) {
    const d = new Date(now);
    d.setDate(d.getDate() - back);
    d.setHours(s.hour, s.minute, 0, 0);
    if (d.getTime() <= now && s.days[d.getDay()]) return d.getTime();
  }
  return null;
}

export function BackgroundEffects() {
  const { state, dispatch } = useStore();
  const stateRef = useRef(state);
  stateRef.current = state;

  // Keep scheduled (silent) notifications in sync with the current fast and settings.
  const act = activeFast(state);
  const s = state.settings;
  const key = [
    act?.id,
    act?.start,
    act?.goalHours,
    act?.planName,
    s.notifyEnd,
    s.notifyStages,
    s.notifyWater,
    s.waterIntervalH,
    s.ongoing,
    s.clock24,
    s.schedule.enabled,
    s.schedule.hour,
    s.schedule.minute,
    s.schedule.autoStart,
    s.schedule.days.join(''),
  ].join('|');

  useEffect(() => {
    const t = setTimeout(() => {
      syncNotifications(stateRef.current);
    }, 600);
    return () => clearTimeout(t);
  }, [key]);

  // Keep the native live notification and home screen widgets in sync (installed Android app only).
  const livePayload = liveAvailable ? buildLivePayload(state) : '';
  useEffect(() => {
    if (!liveAvailable) return;
    const t = setTimeout(() => syncLive(stateRef.current), 300);
    return () => clearTimeout(t);
  }, [livePayload]);

  useEffect(() => {
    if (!liveAvailable) return;
    const sub = AppState.addEventListener('change', (a) => {
      if (a === 'active') syncLive(stateRef.current);
    });
    return () => sub.remove();
  }, []);

  // Auto-start scheduled fasts.
  useEffect(() => {
    const check = () => {
      const st = stateRef.current;
      const sch = st.settings.schedule;
      if (!sch.enabled || !sch.autoStart || activeFast(st)) return;
      const now = Date.now();
      const at = lastScheduledStart(st, now);
      if (at === null || at <= st.settings.lastAutoStart) return;
      const lastEnd = st.fasts.find((f) => f.end !== null)?.end ?? 0;
      if (lastEnd >= at) return; // the user already fasted / ended after this slot
      const goal = nextFastGoal(st, at).goalHours ?? 16;
      if (now - at > goal * HOUR) return; // that fast would already be over
      dispatch({ type: 'settings', patch: { lastAutoStart: at } });
      dispatch({ type: 'startFast', start: at });
    };
    check();
    const timer = setInterval(check, 30_000);
    const sub = AppState.addEventListener('change', (a) => {
      if (a === 'active') check();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [dispatch]);

  return null;
}
