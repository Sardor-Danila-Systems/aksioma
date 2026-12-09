/** App building blocks in the AKSIOMA world: type, pill buttons with a live arrow, cards, chips, attendance cells. */
import { type ReactNode } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import * as Haptics from 'expo-haptics'
import Svg, { Path } from 'react-native-svg'
import { MARK } from '@core/i18n'
import type { Lang, Mark as MarkT } from '@core/types'
import { C, F } from './theme'

export function Display({ children, size = 28, style, color = C.ink }: { children: ReactNode; size?: number; style?: StyleProp<TextStyle>; color?: string }) {
  return (
    <Text style={[{ fontFamily: F.display, fontSize: size, lineHeight: Math.round(size * 1.12), color, letterSpacing: -size * 0.03, includeFontPadding: false }, style]} maxFontSizeMultiplier={1.2}>
      {children}
    </Text>
  )
}

export function T({ children, style, f = 'regular', size = 16, color = C.ink, lines }: { children: ReactNode; style?: StyleProp<TextStyle>; f?: keyof typeof F; size?: number; color?: string; lines?: number }) {
  return (
    <Text numberOfLines={lines} style={[{ fontFamily: F[f], fontSize: size, color, lineHeight: Math.round(size * 1.32) }, style]}>
      {children}
    </Text>
  )
}

export function Arrow({ color = C.ink, size = 18, back }: { color?: string; size?: number; back?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" style={back ? { transform: [{ rotate: '180deg' }] } : undefined}>
      <Path d="M4 10h11M10.5 5l5 5-5 5" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  )
}

/** The AKSIOMA mark: two rounded triangles. */
export function Mark({ size = 28, color = C.red }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size * (676 / 690)} viewBox="296 160 690 676">
      <Path d="M480 500 L622 800 L330 800 Z" stroke={color} strokeWidth={58} strokeLinejoin="round" fill="none" />
      <Path d="M555 348 L645 196 L952 804 L788 804 Z" stroke={color} strokeWidth={58} strokeLinejoin="round" fill="none" />
    </Svg>
  )
}

type Tone = 'red' | 'ink' | 'line' | 'light' | 'soft'
const TONES: Record<Tone, { bg: string; fg: string; arrowBg: string; arrowFg: string; border?: string }> = {
  red: { bg: C.red, fg: C.white, arrowBg: C.white, arrowFg: C.red },
  ink: { bg: C.ink, fg: C.white, arrowBg: C.red, arrowFg: C.white },
  line: { bg: 'transparent', fg: C.ink, arrowBg: C.ink, arrowFg: C.white, border: C.ink },
  light: { bg: C.white, fg: C.ink, arrowBg: C.ink, arrowFg: C.white },
  soft: { bg: C.soft, fg: C.ink, arrowBg: C.ink, arrowFg: C.white },
}

/** Pill with a live arrow: press squashes the pill and pushes the arrow forward (anticipation, follow-through). */
export function Pill({ children, onPress, tone = 'red', arrow = true, disabled, busy, size = 'lg', style }: { children: ReactNode; onPress?: () => void; tone?: Tone; arrow?: boolean; disabled?: boolean; busy?: boolean; size?: 'lg' | 'md' | 'sm'; style?: StyleProp<ViewStyle> }) {
  const p = TONES[tone]
  const scale = useSharedValue(1)
  const shift = useSharedValue(0)
  const a = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }))
  const b = useAnimatedStyle(() => ({ transform: [{ translateX: shift.get() }] }))
  const h = size === 'lg' ? 58 : size === 'md' ? 50 : 42
  return (
    <Pressable
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      onPressIn={() => {
        scale.set(withSpring(0.97, { damping: 18, stiffness: 420 }))
        shift.set(withTiming(3, { duration: 120 }))
      }}
      onPressOut={() => {
        scale.set(withSpring(1, { damping: 12, stiffness: 300 }))
        shift.set(withSpring(0, { damping: 10, stiffness: 260 }))
      }}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
        onPress?.()
      }}
      style={style}
    >
      <Animated.View style={[st.pill, { height: h, backgroundColor: p.bg, borderColor: p.border ?? 'transparent', borderWidth: p.border ? 1.5 : 0, paddingRight: arrow ? 6 : 22, opacity: disabled ? 0.45 : 1 }, a]}>
        <Text style={[st.pillText, { color: p.fg, fontSize: size === 'sm' ? 15 : 17 }]} numberOfLines={1}>
          {children}
        </Text>
        {arrow && (
          <View style={[st.arrow, { width: h - 14, height: h - 14, backgroundColor: p.arrowBg }]}>
            {busy ? (
              <ActivityIndicator color={p.arrowFg} size="small" />
            ) : (
              <Animated.View style={b}>
                <Arrow color={p.arrowFg} />
              </Animated.View>
            )}
          </View>
        )}
      </Animated.View>
    </Pressable>
  )
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress)
    return (
      <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [st.card, pressed && { opacity: 0.85 }, style]}>
        {children}
      </Pressable>
    )
  return <View style={[st.card, style]}>{children}</View>
}

export function Chip({ label, on, onPress, style }: { label: string; on?: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }} style={[st.chip, on ? { backgroundColor: C.ink, borderColor: C.ink } : null, style]}>
      <Text style={[st.chipText, on && { color: C.white }]}>{label}</Text>
    </Pressable>
  )
}

const CELL: Record<MarkT, { bg: string; fg: string; label: Record<Lang, string> }> = {
  present: { bg: C.ink, fg: C.white, label: { ru: '', uz: '' } },
  late: { bg: C.warnDot, fg: C.ink, label: { ru: 'оп', uz: 'kch' } },
  absent: { bg: C.red, fg: C.white, label: { ru: 'н', uz: 'y' } },
  excused: { bg: C.infoBg, fg: C.info, label: { ru: 'ув', uz: 'sb' } },
}

/** One lesson as a cell: marked lessons are filled; future or unmarked lessons are drawn empty, not left out. */
export function MarkCell({ mark, lang, size = 30 }: { mark?: MarkT; lang: Lang; size?: number }) {
  const c = mark ? CELL[mark] : null
  return (
    <View
      accessibilityLabel={mark ? MARK[mark][lang] : '—'}
      style={{ width: size, height: size, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: c?.bg ?? 'transparent', borderWidth: c ? 0 : 1.5, borderColor: C.rule2, borderStyle: c ? 'solid' : 'dashed' }}
    >
      {mark === 'present' ? (
        <Svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24">
          <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={C.white} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      ) : (
        c && (
          <Text style={{ fontFamily: F.semibold, fontSize: 11, color: c.fg }} allowFontScaling={false}>
            {c.label[lang]}
          </Text>
        )
      )}
    </View>
  )
}

export function Badge({ text, tone }: { text: string; tone: 'ok' | 'warn' | 'bad' | 'muted' | 'red' }) {
  const map = { ok: [C.okBg, C.ok], warn: [C.warnBg, C.warn], bad: [C.badBg, C.bad], muted: [C.soft, C.muted], red: [C.redBg, C.red3] } as const
  const [bg, fg] = map[tone]
  return (
    <View style={[st.badge, { backgroundColor: bg }]}>
      <Text style={[st.badgeText, { color: fg }]}>{text}</Text>
    </View>
  )
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.rule2 }} />
}

export const st = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 999, paddingLeft: 24, gap: 14 },
  pillText: { fontFamily: F.medium, flexShrink: 1 },
  arrow: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: C.white, borderRadius: 24, padding: 18, borderWidth: StyleSheet.hairlineWidth, borderColor: C.rule2 },
  chip: { height: 40, paddingHorizontal: 15, borderRadius: 999, borderWidth: 1, borderColor: C.rule2, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: F.medium, fontSize: 15, color: C.ink },
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, height: 26, justifyContent: 'center' },
  badgeText: { fontFamily: F.semibold, fontSize: 12.5 },
})
