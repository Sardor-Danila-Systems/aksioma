/** The child's lessons: what is ahead and how the past ones went. Tapping a lesson opens its topic and homework. */
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { dayLabel, dayStart, hhmm, lessonEnd } from '@core/domain'
import type { AppLesson } from '@core/api'
import { LiveDot } from '@/live'
import { Screen, SubjectDot, Title } from '@/parts'
import { useApp } from '@/state'
import { C } from '@/theme'
import { MarkCell, T } from '@/ui'

export default function Schedule() {
  const { t, lang, state, kid } = useApp()
  if (!state || !kid) return <Screen title={t.schedule.title}>{null}</Screen>
  const now = state.now
  const ahead = kid.lessons.filter((l) => lessonEnd(l) > now)
  const past = kid.lessons.filter((l) => lessonEnd(l) <= now).reverse()
  const byDay = (list: AppLesson[]) =>
    list.reduce<{ day: number; items: AppLesson[] }[]>((acc, l) => {
      const d = dayStart(l.start)
      const last = acc[acc.length - 1]
      if (last && last.day === d) last.items.push(l)
      else acc.push({ day: d, items: [l] })
      return acc
    }, [])
  const Row = ({ l }: { l: AppLesson }) => {
    const g = kid.groups.find((x) => x.id === l.group)
    const live = now >= l.start && now < lessonEnd(l)
    return (
      <Pressable onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.id } })} style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]} accessibilityRole="button">
        <T f="mono" size={15} style={{ width: 50 }}>
          {hhmm(l.start)}
        </T>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            {live ? <LiveDot /> : g && <SubjectDot subject={g.subject} />}
            <T f="semibold" size={15} lines={1} style={{ flexShrink: 1, textDecorationLine: l.cancelled ? 'line-through' : 'none' }}>
              {g?.name[lang] ?? ''}
            </T>
          </View>
          <T size={13} color={C.muted} lines={1}>
            {l.cancelled ? t.schedule.cancelled : l.topic[lang]}
          </T>
        </View>
        {lessonEnd(l) <= now && !l.cancelled && <MarkCell mark={l.mark} lang={lang} size={28} />}
      </Pressable>
    )
  }
  return (
    <Screen title={t.schedule.title}>
      <Title>{t.schedule.upcoming}</Title>
      {byDay(ahead).map((d) => (
        <View key={d.day} style={s.card}>
          <T f="semibold" size={13} color={C.muted} style={{ paddingHorizontal: 16, paddingTop: 12 }}>
            {dayLabel(d.day, now, lang)}
          </T>
          {d.items.map((l) => (
            <Row key={l.id} l={l} />
          ))}
        </View>
      ))}
      <Title>{t.schedule.past}</Title>
      {byDay(past).map((d) => (
        <View key={d.day} style={s.card}>
          <T f="semibold" size={13} color={C.muted} style={{ paddingHorizontal: 16, paddingTop: 12 }}>
            {dayLabel(d.day, now, lang)}
          </T>
          {d.items.map((l) => (
            <Row key={l.id} l={l} />
          ))}
        </View>
      ))}
    </Screen>
  )
}

const s = StyleSheet.create({
  card: { backgroundColor: C.white, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, borderColor: C.rule2, paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 11 },
})
