/** Home: the next lesson with its homework, attendance at a glance, the last test, and what is owed. */
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { dayLabel, firstName, formatScore, hhmm, lessonEnd, money, pct, scoreShare } from '@core/domain'
import { LiveDot } from '@/live'
import { PHOTOS } from '@/photos'
import { Screen, SubjectDot, Title } from '@/parts'
import { fill } from '@/i18n'
import { useApp } from '@/state'
import { C } from '@/theme'
import { Badge, Card, Display, MarkCell, Pill, T } from '@/ui'

export default function Home() {
  const { t, lang, state, kid } = useApp()
  const th = t.home
  if (!state || !kid) return <Screen title={t.common.loading}>{null}</Screen>
  const now = state.now
  const name = state.me.role === 'parent' ? firstName(state.me.name) : firstName(kid.name)
  const upcoming = kid.lessons.filter((l) => !l.cancelled && lessonEnd(l) > now)
  const next = upcoming[0]
  const live = !!next && now >= next.start
  const g = next && kid.groups.find((x) => x.id === next.group)
  const teacher = g?.teachers[0]
  const past = kid.lessons.filter((l) => !l.cancelled && l.start <= now && !(live && l.id === next?.id)).slice(-7)
  const ahead = upcoming.slice(0, 2)
  const tests = kid.tests.filter((x) => x.kind !== 'diag')
  const last = tests[tests.length - 1]
  const sameGroup = last ? tests.filter((x) => x.group === last.group) : []
  const prev = sameGroup.length > 1 ? sameGroup[sameGroup.length - 2] : undefined
  const delta = last && prev ? scoreShare(last.value, last.scale) - scoreShare(prev.value, prev.scale) : null
  const lastGroup = last && kid.groups.find((x) => x.id === last.group)
  const bal = kid.balance
  const hw = next ? kid.lessons.filter((l) => l.group === next.group && l.start < next.start && !l.cancelled).slice(-1)[0]?.homework[lang] : undefined

  return (
    <Screen title={fill(state.me.role === 'parent' ? th.hello : th.helloStudent, { name })}>
      {next && g ? (
        <Card style={{ padding: 0, overflow: 'hidden' }} onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: next.id } })}>
          <View style={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {live ? <LiveDot /> : <SubjectDot subject={g.subject} />}
              <T f="medium" size={14} color={live ? C.red3 : C.muted}>
                {live ? th.now : th.next}
              </T>
            </View>
            <Display size={25} style={{ marginTop: 10 }}>
              {`${dayLabel(next.start, now, lang)}, ${hhmm(next.start)}`}
            </Display>
            <T f="semibold" size={17} style={{ marginTop: 6 }}>
              {g.name[lang]}
            </T>
            <T size={15} color={C.muted}>
              {next.topic[lang]}
            </T>
            {teacher && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
                <Image source={PHOTOS[teacher.photo]} style={{ width: 34, height: 34, borderRadius: 17 }} contentFit="cover" />
                <T size={14} color={C.body} style={{ flex: 1 }}>
                  {teacher.name[lang]} · {g.room[lang]}
                </T>
              </View>
            )}
          </View>
          <View style={s.homework}>
            <T f="semibold" size={13} color={C.info}>
              {th.homework}
            </T>
            <T size={15} style={{ marginTop: 3 }}>
              {hw ?? th.noHomework}
            </T>
          </View>
        </Card>
      ) : (
        <Card>
          <T color={C.muted}>{th.noLessons}</T>
        </Card>
      )}

      <Card onPress={() => router.push('/schedule')}>
        <View style={s.row}>
          <T f="semibold" size={16}>
            {th.attendance}
          </T>
          <T f="medium" size={14} color={C.muted}>
            {kid.att.rate === null ? '—' : fill(th.attRate, { p: pct(kid.att.rate) })}
          </T>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 12 }}>
          {past.map((l) => (
            <MarkCell key={l.id} mark={l.mark} lang={lang} size={28} />
          ))}
          {ahead.map((l) => (
            <MarkCell key={l.id} lang={lang} size={28} />
          ))}
        </View>
      </Card>

      {last && lastGroup && (
        <Card onPress={() => router.push('/progress')}>
          <View style={s.row}>
            <T f="semibold" size={16}>
              {th.lastTest}
            </T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
              <SubjectDot subject={lastGroup.subject} />
              <T size={13} color={C.muted} lines={1}>
                {lastGroup.name[lang]}
              </T>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, flexWrap: 'wrap' }}>
            <Display size={40}>{formatScore(last.value, last.scale)}</Display>
            {delta !== null && Math.abs(delta) >= 0.005 && (
              <Badge tone={delta > 0 ? 'ok' : 'bad'} text={fill(delta > 0 ? th.up : th.down, { d: last.scale === 'pct' ? Math.round(Math.abs(delta) * 100) : last.scale === 'sat' ? Math.round(Math.abs(delta) * 1200) : (Math.abs(delta) * 9).toFixed(1) })} />
            )}
          </View>
          <T size={14} color={C.body} style={{ marginTop: 6 }} lines={1}>
            {last.title[lang]}
          </T>
          {last.avg !== null && (
            <T size={13} color={C.muted}>
              {fill(th.avg, { v: formatScore(last.avg, last.scale) })}
            </T>
          )}
        </Card>
      )}

      <Card style={bal.overdue > 0 ? { borderColor: '#f0c2bd', backgroundColor: C.badBg } : undefined}>
        <T f="semibold" size={16}>
          {th.pay}
        </T>
        <T f={bal.total > 0 ? 'semibold' : 'regular'} size={20} color={bal.overdue > 0 ? C.bad : bal.total > 0 ? C.warn : C.ok} style={{ marginTop: 6 }}>
          {bal.overdue > 0 ? fill(th.overdue, { amount: money(bal.overdue, lang) }) : bal.total > 0 ? fill(th.due, { amount: money(bal.total, lang) }) : th.paid}
        </T>
        {bal.total > 0 && (
          <Pill size="md" onPress={() => router.push({ pathname: '/checkout', params: { kid: kid.id } })} style={{ marginTop: 14 }}>
            {th.payBtn}
          </Pill>
        )}
      </Card>

      <Title>{th.groups}</Title>
      {kid.groups.map((gr) => (
        <Card key={gr.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {gr.teachers[0] && <Image source={PHOTOS[gr.teachers[0].photo]} style={{ width: 44, height: 44, borderRadius: 22 }} contentFit="cover" />}
          <View style={{ flex: 1 }}>
            <T f="semibold" size={16}>
              {gr.name[lang]}
            </T>
            <T size={13} color={C.muted}>
              {gr.teachers.map((x) => x.name[lang]).join(', ')} · {gr.time}
            </T>
          </View>
        </Card>
      ))}
    </Screen>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  homework: { backgroundColor: C.sky, paddingHorizontal: 18, paddingVertical: 14 },
})
