import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { FONTS, useTheme } from '@/lib/theme';
import { formatDate } from '@/lib/time';
import { T } from './ui';

type Point = { t: number; v: number };

function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const mx = (p0.x + p1.x) / 2;
    d += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function LineChart({
  points,
  width,
  height = 190,
  color,
  goal,
  range,
  format = (v: number) => v.toFixed(1),
  unitLabel,
}: {
  points: Point[];
  width: number;
  height?: number;
  color: string;
  goal?: number | null;
  range?: [number, number];
  format?: (v: number) => string;
  unitLabel?: string;
}) {
  const c = useTheme();
  const fade = useRef(new Animated.Value(0)).current;
  const r0 = range?.[0];
  const r1 = range?.[1];
  const count = points.length;
  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [count, r0, r1, fade]);

  if (width <= 0) return <View style={{ height }} />;
  if (points.length === 0) {
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <T sub size={14}>
          No entries in this period yet
        </T>
      </View>
    );
  }

  const padL = 6;
  const padR = 44;
  const padT = 18;
  const padB = 28;
  const w = width - padL - padR;
  const h = height - padT - padB;

  const tMin = range ? range[0] : points[0].t;
  const tMax = range ? range[1] : points[points.length - 1].t;
  const tSpan = Math.max(1, tMax - tMin);
  const vals = points.map((p) => p.v);
  if (goal !== null && goal !== undefined) vals.push(goal);
  let vMin = Math.min(...vals);
  let vMax = Math.max(...vals);
  if (vMax - vMin < 1) {
    vMin -= 0.5;
    vMax += 0.5;
  }
  const pad = (vMax - vMin) * 0.12;
  vMin -= pad;
  vMax += pad;

  const X = (t: number) => padL + ((t - tMin) / tSpan) * w;
  const Y = (v: number) => padT + (1 - (v - vMin) / (vMax - vMin)) * h;

  const pts = points.map((p) => ({ x: X(p.t), y: Y(p.v) }));
  const line = smoothPath(pts);
  const area = pts.length > 1 ? `${line} L ${pts[pts.length - 1].x} ${padT + h} L ${pts[0].x} ${padT + h} Z` : '';
  const grid = [0, 0.5, 1].map((f) => vMin + (vMax - vMin) * (1 - f));
  const ticks = [0, 0.5, 1].map((f) => tMin + tSpan * f);
  const last = pts[pts.length - 1];

  return (
    <Animated.View style={{ opacity: fade }}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0.28} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        {grid.map((v, i) => (
          <React.Fragment key={i}>
            <Line x1={padL} x2={padL + w} y1={Y(v)} y2={Y(v)} stroke={c.border} strokeWidth={1} strokeDasharray="3 5" />
            <SvgText x={padL + w + 6} y={Y(v) + 4} fill={c.faint} fontSize={10} fontFamily={FONTS.semibold}>
              {format(v)}
            </SvgText>
          </React.Fragment>
        ))}
        {goal !== null && goal !== undefined ? (
          <>
            <Line x1={padL} x2={padL + w} y1={Y(goal)} y2={Y(goal)} stroke={c.success} strokeWidth={1.5} strokeDasharray="6 4" />
            <SvgText x={padL + 4} y={Y(goal) - 5} fill={c.success} fontSize={10} fontFamily={FONTS.bold}>
              Goal
            </SvgText>
          </>
        ) : null}
        {area ? <Path d={area} fill="url(#area)" /> : null}
        <Path d={line} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        {pts.length <= 40
          ? pts.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={2.6} fill={color} />)
          : null}
        <Circle cx={last.x} cy={last.y} r={5} fill={color} stroke={c.card} strokeWidth={2} />
        {ticks.map((t, i) => (
          <SvgText
            key={i}
            x={X(t)}
            y={height - 8}
            fill={c.faint}
            fontSize={10}
            fontFamily={FONTS.semibold}
            textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}>
            {formatDate(t)}
          </SvgText>
        ))}
      </Svg>
      {unitLabel ? (
        <T faint size={10} weight="semibold" style={{ position: 'absolute', right: 4, top: 0 }}>
          {unitLabel}
        </T>
      ) : null}
    </Animated.View>
  );
}

export function BarChart({
  bars,
  width,
  height = 170,
  goal,
}: {
  bars: { label: string; value: number; highlight?: boolean }[];
  width: number;
  height?: number;
  goal?: number | null;
}) {
  const c = useTheme();
  const grow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    grow.setValue(0);
    Animated.timing(grow, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [grow, bars.length]);

  if (width <= 0) return <View style={{ height }} />;
  const padT = 18;
  const padB = 24;
  const h = height - padT - padB;
  const max = Math.max(goal ?? 0, ...bars.map((b) => b.value), 1) * 1.1;
  const slot = width / bars.length;
  const bw = Math.min(26, slot * 0.55);

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} style={{ position: 'absolute' }}>
        {goal ? (
          <Line
            x1={0}
            x2={width}
            y1={padT + h - (goal / max) * h}
            y2={padT + h - (goal / max) * h}
            stroke={c.success}
            strokeWidth={1.5}
            strokeDasharray="6 4"
          />
        ) : null}
        <Line x1={0} x2={width} y1={padT + h} y2={padT + h} stroke={c.border} strokeWidth={1} />
        {bars.map((b, i) => (
          <SvgText
            key={i}
            x={slot * i + slot / 2}
            y={height - 6}
            fill={b.highlight ? c.text : c.faint}
            fontSize={11}
            fontFamily={b.highlight ? FONTS.heavy : FONTS.semibold}
            textAnchor="middle">
            {b.label}
          </SvgText>
        ))}
      </Svg>
      {bars.map((b, i) => {
        const bh = Math.max(b.value > 0 ? 4 : 0, (b.value / max) * h);
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: slot * i + slot / 2 - bw / 2,
              top: padT + h - bh,
              width: bw,
              height: bh,
              transform: [{ translateY: grow.interpolate({ inputRange: [0, 1], outputRange: [bh / 2, 0] }) }, { scaleY: grow }],
            }}>
            <Svg width={bw} height={Math.max(bh, 0.01)}>
              <Defs>
                <LinearGradient id={`bar${i}`} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={c.gradient[1]} />
                  <Stop offset="1" stopColor={c.gradient[0]} />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={0} width={bw} height={bh} rx={Math.min(8, bw / 2)} fill={`url(#bar${i})`} />
            </Svg>
          </Animated.View>
        );
      })}
      {bars.map((b, i) =>
        b.value > 0 ? (
          <T
            key={`v${i}`}
            size={10}
            weight="bold"
            sub
            center
            style={{ position: 'absolute', width: slot, left: slot * i, top: padT + h - Math.max(4, (b.value / max) * h) - 15 }}>
            {b.value >= 10 ? Math.round(b.value) : b.value.toFixed(1)}
          </T>
        ) : null,
      )}
    </View>
  );
}
