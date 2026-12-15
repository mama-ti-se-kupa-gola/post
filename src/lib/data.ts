// Static content for Post: fasting stages, quick plans and multi-week programs.
// Stage information is general educational content, not medical advice.

export type Stage = {
  id: string;
  name: string;
  emoji: string;
  startH: number;
  endH: number | null;
  color: string;
  summary: string;
  happening: string;
  feel: string;
  tips: string[];
};

export const STAGES: Stage[] = [
  {
    id: 'digest',
    name: 'Digesting',
    emoji: '🍽️',
    startH: 0,
    endH: 4,
    color: '#60A5FA',
    summary: 'Your body is still processing your last meal.',
    happening:
      'Blood sugar and insulin rise after eating while your body digests and stores incoming energy. Nothing special to do yet. The fast has simply begun.',
    feel: 'You should feel normal and satisfied.',
    tips: [
      'Water, black coffee and plain tea are fine from the start.',
      'Finishing your last meal with protein and fibre tends to make the next hours easier.',
    ],
  },
  {
    id: 'sugar',
    name: 'Blood Sugar Drops',
    emoji: '🩸',
    startH: 4,
    endH: 8,
    color: '#F87171',
    summary: 'Insulin settles and blood sugar returns to baseline.',
    happening:
      'With digestion mostly finished, insulin falls back toward baseline. Your body begins drawing on stored glycogen in the liver to keep blood sugar steady.',
    feel: 'The first hunger signals often show up here, usually around your normal meal times.',
    tips: [
      'Hunger tends to come in waves of roughly 15 to 30 minutes, then fade.',
      'A glass of water or sparkling water often takes the edge off.',
    ],
  },
  {
    id: 'switch',
    name: 'Fuel Switch',
    emoji: '⚡',
    startH: 8,
    endH: 12,
    color: '#FBBF24',
    summary: 'Glycogen runs lower and fat starts joining in as fuel.',
    happening:
      'Liver glycogen keeps dropping. Your body gradually increases fat breakdown, releasing fatty acids into the blood to share the energy load.',
    feel: 'Many people notice steady energy. Some feel a mild dip before it evens out.',
    tips: [
      'Keep busy. Distraction is one of the most effective hunger tools.',
      'Sweeteners in drinks can trigger cravings for some people. Notice what works for you.',
    ],
  },
  {
    id: 'fatburn',
    name: 'Fat Burning',
    emoji: '🔥',
    startH: 12,
    endH: 18,
    color: '#FB923C',
    summary: 'Fat becomes a major energy source.',
    happening:
      'Glycogen is getting low, so fat burning ramps up noticeably. This is the zone that common plans like 14:10 and 16:8 are built around.',
    feel: 'Hunger is often lower than in the first hours. Focus can feel sharper.',
    tips: [
      'If you feel light-headed, a pinch of salt in water can help.',
      'Gentle walking pairs well with this stage.',
    ],
  },
  {
    id: 'ketosis',
    name: 'Ketosis',
    emoji: '🧪',
    startH: 18,
    endH: 24,
    color: '#A78BFA',
    summary: 'The liver produces ketones as an alternative fuel.',
    happening:
      'With glycogen largely used, the liver converts fatty acids into ketones, which the brain and muscles can use for energy. Ketone levels keep rising the longer you fast.',
    feel: 'Some people report clear thinking. Others feel tired the first few times.',
    tips: [
      'Electrolytes (sodium, potassium, magnesium) matter more as fasts get longer.',
      'If you feel unwell, ending the fast is always the right call.',
    ],
  },
  {
    id: 'autophagy',
    name: 'Autophagy',
    emoji: '♻️',
    startH: 24,
    endH: 48,
    color: '#2DD4BF',
    summary: 'Cellular clean-up processes are thought to increase.',
    happening:
      'Autophagy is the process cells use to break down and recycle old components. Research, mostly in animals, suggests fasting increases it. The exact timing in humans is still being studied.',
    feel: 'Hunger often eases after the first day, though energy can vary.',
    tips: [
      'Fasts beyond 24 hours are best discussed with a doctor, especially with any medical condition or medication.',
      'Break longer fasts gently with a small, easy-to-digest meal.',
    ],
  },
  {
    id: 'growth',
    name: 'Growth Hormone Rise',
    emoji: '💪',
    startH: 48,
    endH: 72,
    color: '#34D399',
    summary: 'Growth hormone levels tend to climb.',
    happening:
      'Studies have observed raised growth hormone during extended fasting, which helps preserve lean tissue while fat is used for energy.',
    feel: 'Energy may feel stable, but sleep and mood can be affected.',
    tips: [
      'Extended fasting is not suitable for everyone. Medical supervision is recommended.',
      'Keep up fluids and electrolytes throughout.',
    ],
  },
  {
    id: 'immune',
    name: 'Immune Reset',
    emoji: '🛡️',
    startH: 72,
    endH: null,
    color: '#38BDF8',
    summary: 'Prolonged fasting is linked with immune cell turnover.',
    happening:
      'Early research suggests prolonged fasting may prompt the body to recycle older immune cells, with regeneration after refeeding. Much of this comes from limited studies.',
    feel: 'Fatigue is common at this length. Listen to your body.',
    tips: [
      'Fasts of three days or more should only be done with medical guidance.',
      'Refeed slowly over a day or two.',
    ],
  },
];

export function stageAt(hours: number): Stage {
  let current = STAGES[0];
  for (const s of STAGES) {
    if (hours >= s.startH) current = s;
  }
  return current;
}

export function nextStage(hours: number): Stage | null {
  for (const s of STAGES) {
    if (s.startH > hours) return s;
  }
  return null;
}

export type Level = 'beginner' | 'intermediate' | 'advanced' | 'extended' | 'custom';

export type Plan = {
  id: string;
  name: string;
  /** Fasting hours. null means Flexi (no goal). */
  fastHours: number | null;
  level: Level;
};

export const FLEXI: Plan = { id: 'flexi', name: 'Flexi', fastHours: null, level: 'custom' };

function ratio(h: number, level: Level): Plan {
  return { id: `r${h}`, name: `${h}:${24 - h}`, fastHours: h, level };
}

export const QUICK_PLANS: { title: string; level: Level; plans: Plan[] }[] = [
  { title: 'Beginner plans', level: 'beginner', plans: [12, 13, 14, 15].map((h) => ratio(h, 'beginner')) },
  { title: 'Intermediate plans', level: 'intermediate', plans: [16, 17, 18, 19].map((h) => ratio(h, 'intermediate')) },
  { title: 'Advanced plans', level: 'advanced', plans: [20, 21, 22, 23].map((h) => ratio(h, 'advanced')) },
  {
    title: 'Extended fasts',
    level: 'extended',
    plans: [24, 36, 48, 72].map((h) => ({ id: `x${h}`, name: `${h}h`, fastHours: h, level: 'extended' as Level })),
  },
];

export const ALL_BUILTIN_PLANS: Plan[] = [FLEXI, ...QUICK_PLANS.flatMap((g) => g.plans)];

export function planLabel(p: Plan): string {
  if (p.fastHours === null) return 'Flexi';
  if (p.id === 'r23') return '23:1 · OMAD';
  return p.name;
}

export type Program = {
  id: string;
  name: string;
  emoji: string;
  color: string;
  level: 'Beginner' | 'Intermediate' | 'Experienced' | 'Advanced';
  description: string;
  highlights: string[];
  /** Goal fasting hours for each day. */
  days: number[];
};

const rep = (h: number, n: number) => Array.from({ length: n }, () => h);

export const PROGRAMS: Program[] = [
  {
    id: 'gentle-start',
    name: 'Gentle Start',
    emoji: '🌱',
    color: '#34D399',
    level: 'Beginner',
    description: 'Ease into fasting with small steps from 12 to 16 hours over two weeks.',
    highlights: ['Starts with an overnight 12-hour fast', 'Adds about an hour every couple of days', 'Ends comfortably at 16:8'],
    days: [12, 12, 13, 13, 14, 14, 14, 15, 15, 15, 16, 16, 16, 16],
  },
  {
    id: 'steady-burn',
    name: 'Steady Burn',
    emoji: '🔥',
    color: '#FB923C',
    level: 'Intermediate',
    description: 'Three weeks built around 16 to 18 hour fasts for steady fat loss.',
    highlights: ['Week 1 locks in 16:8', 'Week 2 alternates 16 and 18 hours', 'Week 3 settles at 18:6'],
    days: [...rep(16, 7), 16, 18, 16, 18, 16, 18, 16, ...rep(18, 7)],
  },
  {
    id: 'sharp-focus',
    name: 'Sharp Focus',
    emoji: '🎯',
    color: '#C084FC',
    level: 'Experienced',
    description: 'Longer morning fasts for focus and energy, peaking at 20:4.',
    highlights: ['Builds from 18 to 20 hours', 'Rest days at 16 hours each week', 'Great for busy work weeks'],
    days: [18, 18, 19, 19, 18, 16, 16, 19, 19, 20, 20, 19, 16, 16, 20, 20, 20, 20, 19, 16, 16],
  },
  {
    id: 'deep-reset',
    name: 'Deep Reset',
    emoji: '🌊',
    color: '#38BDF8',
    level: 'Advanced',
    description: 'Four weeks of OMAD-style eating with one 24-hour fast each week.',
    highlights: ['20 to 23 hour daily fasts', 'One 24-hour fast per week', 'For experienced fasters only'],
    days: [20, 21, 22, 23, 24, 18, 18, 21, 22, 23, 23, 24, 18, 18, 22, 23, 23, 23, 24, 18, 18, 22, 23, 23, 23, 24, 18, 18],
  },
];

export const MOODS = [
  { v: 1, e: '😫', label: 'Rough' },
  { v: 2, e: '😕', label: 'Meh' },
  { v: 3, e: '🙂', label: 'Okay' },
  { v: 4, e: '😊', label: 'Good' },
  { v: 5, e: '🤩', label: 'Great' },
];

export type TrackerKind = 'weight' | 'measurements' | 'ketones' | 'electrolytes' | 'mood';

export type TrackerField = { key: string; label: string; unit: string; step: number; decimals: number };

export const TRACKERS: Record<
  TrackerKind,
  { title: string; emoji: string; color: string; description: string; fields: TrackerField[] }
> = {
  weight: {
    title: 'Weight',
    emoji: '⚖️',
    color: '#A3E635',
    description: 'Log your body weight to see your trend.',
    fields: [{ key: 'kg', label: 'Weight', unit: 'kg', step: 0.1, decimals: 1 }],
  },
  measurements: {
    title: 'Body Measurements',
    emoji: '📏',
    color: '#818CF8',
    description: 'Track waist, hips and more. Leave any field empty to skip it.',
    fields: [
      { key: 'waist', label: 'Waist', unit: 'cm', step: 0.5, decimals: 1 },
      { key: 'hips', label: 'Hips', unit: 'cm', step: 0.5, decimals: 1 },
      { key: 'chest', label: 'Chest', unit: 'cm', step: 0.5, decimals: 1 },
      { key: 'arm', label: 'Arm', unit: 'cm', step: 0.5, decimals: 1 },
      { key: 'thigh', label: 'Thigh', unit: 'cm', step: 0.5, decimals: 1 },
      { key: 'bodyfat', label: 'Body fat', unit: '%', step: 0.1, decimals: 1 },
    ],
  },
  ketones: {
    title: 'Ketones & Glucose',
    emoji: '❤️',
    color: '#F87171',
    description: 'Record readings from your meter.',
    fields: [
      { key: 'ketones', label: 'Ketones', unit: 'mmol/L', step: 0.1, decimals: 1 },
      { key: 'glucose', label: 'Glucose', unit: 'mmol/L', step: 0.1, decimals: 1 },
    ],
  },
  electrolytes: {
    title: 'Electrolytes',
    emoji: '⚡',
    color: '#22D3EE',
    description: 'Keep tabs on sodium, potassium and magnesium intake.',
    fields: [
      { key: 'sodium', label: 'Sodium', unit: 'mg', step: 100, decimals: 0 },
      { key: 'potassium', label: 'Potassium', unit: 'mg', step: 100, decimals: 0 },
      { key: 'magnesium', label: 'Magnesium', unit: 'mg', step: 50, decimals: 0 },
    ],
  },
  mood: {
    title: 'Mood & Notes',
    emoji: '📝',
    color: '#2DD4BF',
    description: 'How are you feeling today?',
    fields: [],
  },
};
