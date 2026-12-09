/** One lesson as a sheet: when, with whom, the topic, the homework and the teacher's mark. */
import { Image } from 'expo-image'
import { useLocalSearchParams } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { dateLong, hhmm, lessonEnd } from '@core/domain'
import { MARK } from '@core/i18n'
import { PHOTOS } from '@/photos'
import { SubjectDot } from '@/parts'
import { useApp } from '@/state'
import { C } from '@/theme'
import { Card, Display, MarkCell, T } from '@/ui'

export default function LessonSheet() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, lang, state } = useApp()
  const kid = state?.kids.find((k) => k.lessons.some((l) => l.id === id))
  const l = kid?.lessons.find((x) => x.id === id)
  if (!state || !kid || !l) return null
  const g = kid.groups.find((x) => x.id === l.group)
  const done = lessonEnd(l) <= state.now
  return (
    <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 28, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {g && <SubjectDot subject={g.subject} />}
        <T f="medium" size={14} color={C.muted}>
          {g?.name[lang]}
        </T>
      </View>
      <Display size={24}>{`${dateLong(l.start, lang)}, ${hhmm(l.start)}`}</Display>
      {g?.teachers[0] && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Image source={PHOTOS[g.teachers[0].photo]} style={{ width: 36, height: 36, borderRadius: 18 }} contentFit="cover" />
          <T size={15} color={C.body}>
            {g.teachers[0].name[lang]} · {g.room[lang]}
          </T>
        </View>
      )}
      <Card>
        <T f="semibold" size={13} color={C.muted}>
          {t.lesson.topic}
        </T>
        <T f="semibold" size={17} style={{ marginTop: 4 }}>
          {l.topic[lang]}
        </T>
      </Card>
      <Card style={{ backgroundColor: C.sky, borderColor: C.sky }}>
        <T f="semibold" size={13} color={C.info}>
          {t.lesson.homework}
        </T>
        <T size={16} style={{ marginTop: 4 }}>
          {l.homework[lang] || t.lesson.noHw}
        </T>
      </Card>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <MarkCell mark={l.mark} lang={lang} size={34} />
        <View style={{ flex: 1 }}>
          <T f="semibold" size={13} color={C.muted}>
            {t.lesson.mark}
          </T>
          <T f="semibold" size={16}>
            {l.cancelled ? t.schedule.cancelled : !done ? t.lesson.notYet : l.mark ? MARK[l.mark][lang] : t.schedule.notMarked}
          </T>
        </View>
      </Card>
    </ScrollView>
  )
}
