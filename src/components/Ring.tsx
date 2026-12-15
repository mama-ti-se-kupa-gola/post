import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Stage, STAGES } from '@/lib/data';
import { gradientAt, useTheme } from '@/lib/theme';
import { T } from './ui';

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Props = {
  size: number;
  /** 0..1 */
  progress: number;
  /** Hours represented by a full ring, used to place stage markers. */
  scaleHours: number | null;
  /** Elapsed hours, used to highlight reached markers. */
  elapsedHours: number;
  active: boolean;
  colors?: [string, string, string];
  onPressStage?: (s: Stage) => void;
  children?: React.ReactNode;
};

const SEGMENTS = 120;

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
}

export function Ring({ size, progress, scaleHours, elapsedHours, active, colors, onPressStage, children }: Props) {
  const c = useTheme();
  const stops = colors ?? c.gradient;
  const stroke = Math.round(size * 0.085);
  const markerD = stroke + 8;
  const r = (size - markerD) / 2 - 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const target = Math.max(0, Math.min(1, progress));

  const anim = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: target,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [target, anim]);

  useEffect(() => {
    if (!active) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, pulse]);

  const segments = useMemo(() => {
    const out: { d: string; color: string }[] = [];
    const step = 360 / SEGMENTS;
    for (let i = 0; i < SEGMENTS; i++) {
      const a0 = i * step;
      const a1 = i === SEGMENTS - 1 ? 360 - 0.01 : a0 + step + 0.9;
      const p0 = polar(cx, cy, r, a0);
      const p1 = polar(cx, cy, r, a1);
      out.push({
        d: `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A ${r} ${r} 0 0 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
        color: gradientAt(stops, i / (SEGMENTS - 1)),
      });
    }
    return out;
  }, [cx, cy, r, stops]);

  // Cover path: starts at 12 o'clock, runs counter-clockwise, hides the unfilled part.
  const coverD = `M ${cx} ${cy - r} A ${r} ${r} 0 1 0 ${cx} ${cy + r} A ${r} ${r} 0 1 0 ${cx} ${cy - r}`;
  const dashOffset = anim.interpolate({ inputRange: [0, 1], outputRange: [0, circumference] });
  const rotate = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  const markers =
    scaleHours && scaleHours > 0
      ? STAGES.filter((s) => s.startH > 0 && s.startH < scaleHours).map((s) => {
          const pos = polar(cx, cy, r, (s.startH / scaleHours) * 360);
          return { stage: s, x: pos.x, y: pos.y };
        })
      : [];

  const knobD = stroke + 6;
  const headColor = gradientAt(stops, target);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cy} r={r} stroke={c.track} strokeWidth={stroke} fill="none" />
        {segments.map((s, i) => (
          <Path key={i} d={s.d} stroke={s.color} strokeWidth={stroke} fill="none" />
        ))}
        <AnimatedPath
          d={coverD}
          stroke={c.track}
          strokeWidth={stroke + 2}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
        />
      </Svg>

      {/* Rounded start cap */}
      {target > 0.002 ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: cx - stroke / 2,
            top: cy - r - stroke / 2,
            width: stroke,
            height: stroke,
            borderRadius: stroke / 2,
            backgroundColor: stops[0],
          }}
        />
      ) : null}

      {/* Progress head that rides around the ring */}
      {target > 0.002 ? (
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, transform: [{ rotate }] }}>
          <View style={{ position: 'absolute', left: cx - knobD / 2, top: cy - r - knobD / 2, width: knobD, height: knobD }}>
            {active ? (
              <Animated.View
                style={{
                  position: 'absolute',
                  width: knobD,
                  height: knobD,
                  borderRadius: knobD / 2,
                  backgroundColor: headColor,
                  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
                  transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2] }) }],
                }}
              />
            ) : null}
            <View
              style={{
                width: knobD,
                height: knobD,
                borderRadius: knobD / 2,
                backgroundColor: headColor,
                borderWidth: 3,
                borderColor: c.isLight ? '#FFFFFF' : '#F5F6FA',
              }}
            />
          </View>
        </Animated.View>
      ) : null}

      {/* Stage markers */}
      {markers.map((m) => {
        const reached = elapsedHours >= m.stage.startH && active;
        return (
          <Pressable
            key={m.stage.id}
            onPress={() => onPressStage?.(m.stage)}
            hitSlop={6}
            style={{
              position: 'absolute',
              left: m.x - markerD / 2,
              top: m.y - markerD / 2,
              width: markerD,
              height: markerD,
              borderRadius: markerD / 2,
              backgroundColor: c.isLight ? '#FFFFFF' : '#15151B',
              borderWidth: 2,
              borderColor: reached ? m.stage.color : c.isLight ? c.border : '#2A2A33',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <T size={markerD * 0.42} style={{ opacity: reached ? 1 : 0.55 }}>
              {m.stage.emoji}
            </T>
          </Pressable>
        );
      })}

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          left: markerD,
          right: markerD,
          top: markerD,
          bottom: markerD,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {children}
      </View>
    </View>
  );
}
