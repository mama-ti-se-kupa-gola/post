import { PostLive } from '../../modules/post-live';
import { STAGES } from './data';
import { activeFast, nextFastGoal, State } from './store';
import { buildPalette } from './theme';
import { HOUR } from './time';

/** True in the installed Android app (live notification + widgets available). False in Expo Go. */
export const liveAvailable = PostLive !== null;

/** Everything the native live notification and widgets need, as JSON. */
export function buildLivePayload(state: State, now = Date.now()): string {
  const s = state.settings;
  const fast = activeFast(state);
  const lastDone = state.fasts.find((f) => f.end !== null) ?? null;
  const upcoming = nextFastGoal(state, now);
  const palette = buildPalette(s.theme, s.accent);
  return JSON.stringify({
    active: fast !== null,
    start: fast ? fast.start : null,
    goalMs: fast && fast.goalHours !== null ? Math.round(fast.goalHours * HOUR) : null,
    planName: fast ? fast.planName : upcoming.label,
    lastEnd: lastDone?.end ?? null,
    nextGoalHours: upcoming.goalHours,
    nextLabel: upcoming.label,
    mode: s.timerMode,
    format: s.durationFormat,
    notify: s.ongoing,
    theme: s.theme,
    colors: palette.gradient,
    primary: palette.primary,
    stages: STAGES.map((st) => ({ h: st.startH, name: st.name, emoji: st.emoji })),
    clock24: s.clock24,
  });
}

export function syncLive(state: State): void {
  if (!PostLive) return;
  PostLive.sync(buildLivePayload(state)).catch(() => {});
}
