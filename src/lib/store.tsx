import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import { ALL_BUILTIN_PLANS, FLEXI, Plan, PROGRAMS, Program, TrackerKind } from './data';
import { AccentKey, ThemeMode } from './theme';
import { daysBetween, uid } from './time';

export type Fast = {
  id: string;
  start: number;
  end: number | null;
  /** Goal in hours, null for open-ended (Flexi). */
  goalHours: number | null;
  planName: string;
  note?: string;
  mood?: number;
};

export type WaterEntry = { id: string; t: number; ml: number };

export type Entry = {
  id: string;
  t: number;
  kind: TrackerKind;
  values: Record<string, number>;
  mood?: number;
  note?: string;
};

export type ProgramState = { id: string; startedAt: number } | null;

export type Settings = {
  onboarded: boolean;
  theme: ThemeMode;
  accent: AccentKey;
  clock24: boolean;
  weekStartsMonday: boolean;
  weightUnit: 'kg' | 'lb';
  waterUnit: 'ml' | 'oz';
  waterGoalMl: number;
  waterSizes: [number, number, number];
  haptics: boolean;
  showSeconds: boolean;
  /** What the timer (and live notification) shows: time fasted, or time left to the goal. */
  timerMode: 'elapsed' | 'remaining';
  /** 'days' shows "4d 4h", 'hours' shows "100h 12m". */
  durationFormat: 'days' | 'hours';
  goalWeightKg: number | null;
  goal: 'weight' | 'focus' | 'energy' | 'health' | null;
  experience: 'new' | 'some' | 'experienced' | null;
  notifyEnd: boolean;
  notifyStages: boolean;
  notifyWater: boolean;
  waterIntervalH: number;
  ongoing: boolean;
  schedule: {
    enabled: boolean;
    hour: number;
    minute: number;
    /** Index 0 = Sunday. */
    days: boolean[];
    autoStart: boolean;
  };
  lastAutoStart: number;
};

export type State = {
  version: 1;
  fasts: Fast[];
  currentPlanId: string;
  customPlans: Plan[];
  program: ProgramState;
  water: WaterEntry[];
  entries: Entry[];
  settings: Settings;
};

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  theme: 'black',
  accent: 'indigo',
  clock24: true,
  weekStartsMonday: true,
  weightUnit: 'kg',
  waterUnit: 'ml',
  waterGoalMl: 2000,
  waterSizes: [250, 200, 500],
  haptics: true,
  showSeconds: true,
  timerMode: 'elapsed',
  durationFormat: 'days',
  goalWeightKg: null,
  goal: null,
  experience: null,
  notifyEnd: false,
  notifyStages: false,
  notifyWater: false,
  waterIntervalH: 2,
  ongoing: false,
  schedule: { enabled: false, hour: 20, minute: 0, days: [true, true, true, true, true, true, true], autoStart: true },
  lastAutoStart: 0,
};

export const INITIAL_STATE: State = {
  version: 1,
  fasts: [],
  currentPlanId: 'r16',
  customPlans: [],
  program: null,
  water: [],
  entries: [],
  settings: DEFAULT_SETTINGS,
};

type Action =
  | { type: 'hydrate'; state: State }
  | { type: 'startFast'; start: number }
  | { type: 'stopFast'; end: number; mood?: number }
  | { type: 'updateActive'; start?: number; goalHours?: number | null }
  | { type: 'upsertFast'; fast: Fast }
  | { type: 'deleteFast'; id: string }
  | { type: 'setPlan'; planId: string }
  | { type: 'saveCustomPlan'; plan: Plan }
  | { type: 'deleteCustomPlan'; id: string }
  | { type: 'startProgram'; id: string; start: number }
  | { type: 'stopProgram' }
  | { type: 'addWater'; ml: number; t: number }
  | { type: 'removeWater'; id: string }
  | { type: 'addEntry'; entry: Entry }
  | { type: 'deleteEntry'; id: string }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'reset' };

export function findPlan(state: State, id: string): Plan {
  return ALL_BUILTIN_PLANS.find((p) => p.id === id) ?? state.customPlans.find((p) => p.id === id) ?? FLEXI;
}

export function programInfo(state: State, now = Date.now()) {
  if (!state.program) return null;
  const program = PROGRAMS.find((p) => p.id === state.program?.id);
  if (!program) return null;
  const dayIndex = daysBetween(state.program.startedAt, now);
  const finished = dayIndex >= program.days.length;
  const todayGoal = finished || dayIndex < 0 ? null : program.days[dayIndex];
  return { program, dayIndex, finished, todayGoal };
}

/** Goal hours and label for a fast started now. */
export function nextFastGoal(state: State, now = Date.now()): { goalHours: number | null; label: string } {
  const info = programInfo(state, now);
  if (info && info.todayGoal !== null) {
    return { goalHours: info.todayGoal, label: `${info.program.name} · Day ${info.dayIndex + 1}` };
  }
  const plan = findPlan(state, state.currentPlanId);
  return { goalHours: plan.fastHours, label: plan.fastHours === null ? 'Flexi' : plan.name };
}

export function activeFast(state: State): Fast | null {
  return state.fasts.find((f) => f.end === null) ?? null;
}

function sortFasts(fasts: Fast[]) {
  return [...fasts].sort((a, b) => b.start - a.start);
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hydrate':
      return action.state;
    case 'startFast': {
      if (activeFast(state)) return state;
      const goal = nextFastGoal(state, action.start);
      const fast: Fast = {
        id: uid(),
        start: action.start,
        end: null,
        goalHours: goal.goalHours,
        planName: goal.label,
      };
      return { ...state, fasts: sortFasts([fast, ...state.fasts]) };
    }
    case 'stopFast': {
      const act = activeFast(state);
      if (!act) return state;
      const end = Math.max(action.end, act.start + 60_000);
      return {
        ...state,
        fasts: state.fasts.map((f) => (f.id === act.id ? { ...f, end, mood: action.mood ?? f.mood } : f)),
      };
    }
    case 'updateActive': {
      const act = activeFast(state);
      if (!act) return state;
      return {
        ...state,
        fasts: sortFasts(
          state.fasts.map((f) =>
            f.id === act.id
              ? {
                  ...f,
                  start: action.start ?? f.start,
                  goalHours: action.goalHours !== undefined ? action.goalHours : f.goalHours,
                }
              : f,
          ),
        ),
      };
    }
    case 'upsertFast': {
      const exists = state.fasts.some((f) => f.id === action.fast.id);
      const fasts = exists
        ? state.fasts.map((f) => (f.id === action.fast.id ? action.fast : f))
        : [action.fast, ...state.fasts];
      return { ...state, fasts: sortFasts(fasts) };
    }
    case 'deleteFast':
      return { ...state, fasts: state.fasts.filter((f) => f.id !== action.id) };
    case 'setPlan': {
      const plan = findPlan(state, action.planId);
      const act = activeFast(state);
      const fasts = act
        ? state.fasts.map((f) =>
            f.id === act.id
              ? { ...f, goalHours: plan.fastHours, planName: plan.fastHours === null ? 'Flexi' : plan.name }
              : f,
          )
        : state.fasts;
      return { ...state, currentPlanId: plan.id, program: null, fasts };
    }
    case 'saveCustomPlan': {
      const exists = state.customPlans.some((p) => p.id === action.plan.id);
      const customPlans = exists
        ? state.customPlans.map((p) => (p.id === action.plan.id ? action.plan : p))
        : [...state.customPlans, action.plan];
      return { ...state, customPlans };
    }
    case 'deleteCustomPlan':
      return {
        ...state,
        customPlans: state.customPlans.filter((p) => p.id !== action.id),
        currentPlanId: state.currentPlanId === action.id ? 'r16' : state.currentPlanId,
      };
    case 'startProgram': {
      const program = PROGRAMS.find((p) => p.id === action.id);
      if (!program) return state;
      const next: State = { ...state, program: { id: action.id, startedAt: action.start } };
      const act = activeFast(state);
      if (act) {
        const goal = nextFastGoal(next, Date.now());
        next.fasts = state.fasts.map((f) =>
          f.id === act.id ? { ...f, goalHours: goal.goalHours, planName: goal.label } : f,
        );
      }
      return next;
    }
    case 'stopProgram':
      return { ...state, program: null };
    case 'addWater':
      return { ...state, water: [{ id: uid(), t: action.t, ml: action.ml }, ...state.water] };
    case 'removeWater':
      return { ...state, water: state.water.filter((w) => w.id !== action.id) };
    case 'addEntry':
      return {
        ...state,
        entries: [action.entry, ...state.entries.filter((e) => e.id !== action.entry.id)].sort((a, b) => b.t - a.t),
      };
    case 'deleteEntry':
      return { ...state, entries: state.entries.filter((e) => e.id !== action.id) };
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'reset':
      return { ...INITIAL_STATE, settings: { ...DEFAULT_SETTINGS, onboarded: true } };
    default:
      return state;
  }
}

const STORAGE_KEY = 'post.state.v1';

/** Merge unknown / partial saved data onto defaults so older saves keep working. */
export function normalizeState(raw: unknown): State | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<State>;
  if (!Array.isArray(r.fasts)) return null;
  const settings = { ...DEFAULT_SETTINGS, ...(r.settings ?? {}) };
  settings.schedule = { ...DEFAULT_SETTINGS.schedule, ...(r.settings?.schedule ?? {}) };
  if (!Array.isArray(settings.schedule.days) || settings.schedule.days.length !== 7) {
    settings.schedule.days = [...DEFAULT_SETTINGS.schedule.days];
  }
  if (settings.timerMode !== 'elapsed' && settings.timerMode !== 'remaining') settings.timerMode = 'elapsed';
  if (settings.durationFormat !== 'days' && settings.durationFormat !== 'hours') settings.durationFormat = 'days';
  if (!Array.isArray(settings.waterSizes) || settings.waterSizes.length !== 3) {
    settings.waterSizes = [...DEFAULT_SETTINGS.waterSizes];
  }
  const fasts = r.fasts
    .filter((f): f is Fast => !!f && typeof f.start === 'number' && typeof f.id === 'string')
    .map((f) => ({
      ...f,
      end: typeof f.end === 'number' ? f.end : null,
      goalHours: typeof f.goalHours === 'number' ? f.goalHours : null,
      planName: typeof f.planName === 'string' ? f.planName : 'Fast',
    }));
  // Only one fast may be active.
  let seenActive = false;
  const cleaned = sortFasts(fasts).map((f) => {
    if (f.end === null) {
      if (seenActive) return { ...f, end: f.start + 60_000 };
      seenActive = true;
    }
    return f;
  });
  return {
    version: 1,
    fasts: cleaned,
    currentPlanId: typeof r.currentPlanId === 'string' ? r.currentPlanId : 'r16',
    customPlans: Array.isArray(r.customPlans) ? r.customPlans : [],
    program: r.program && typeof r.program.id === 'string' ? r.program : null,
    water: Array.isArray(r.water) ? r.water : [],
    entries: Array.isArray(r.entries) ? r.entries : [],
    settings,
  };
}

type Store = {
  state: State;
  dispatch: React.Dispatch<Action>;
  ready: boolean;
  importState: (raw: unknown) => boolean;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const json = await AsyncStorage.getItem(STORAGE_KEY);
        if (json && !cancelled) {
          const parsed = normalizeState(JSON.parse(json));
          if (parsed) dispatch({ type: 'hydrate', state: parsed });
        }
      } catch {
        // Corrupt or missing data: start fresh.
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    }, 250);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [state, ready]);

  const value = useMemo<Store>(
    () => ({
      state,
      dispatch,
      ready,
      importState: (raw: unknown) => {
        const parsed = normalizeState(raw);
        if (!parsed) return false;
        dispatch({ type: 'hydrate', state: { ...parsed, settings: { ...parsed.settings, onboarded: true } } });
        return true;
      },
    }),
    [state, ready],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function newEntry(kind: TrackerKind, values: Record<string, number>, t: number, extra?: Partial<Entry>): Entry {
  return { id: uid(), t, kind, values, ...extra };
}

export function getProgram(id: string): Program | undefined {
  return PROGRAMS.find((p) => p.id === id);
}
