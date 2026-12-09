/** Profile: who is signed in, the children, the language, and how to reach the centre. */
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { CENTRE } from '@core/centre'
import { formatPhone, gradeLabel } from '@core/domain'
import { Screen, Title } from '@/parts'
import { useApp } from '@/state'
import { C } from '@/theme'
import { Card, Mark, Pill, T } from '@/ui'

export default function Profile() {
  const { t, lang, state, setLang, signOut } = useApp()
  if (!state) return <Screen title={t.profile.title}>{null}</Screen>
  const tp = t.profile
  return (
    <Screen title={tp.title}>
      <Card>
        <T f="semibold" size={13} color={C.muted}>
          {state.me.role === 'parent' ? tp.parent : tp.student}
        </T>
        <T f="semibold" size={19} style={{ marginTop: 4 }}>
          {state.me.name}
        </T>
        <T f="mono" size={14} color={C.muted} style={{ marginTop: 2 }}>
          {formatPhone(state.me.phone)}
        </T>
      </Card>

      {state.me.role === 'parent' && (
        <>
          <Title>{tp.kids}</Title>
          {state.kids.map((k) => (
            <Card key={k.id}>
              <T f="semibold" size={16}>
                {k.name}
              </T>
              <T size={14} color={C.muted}>
                {[gradeLabel(k.grade, lang), k.school].filter(Boolean).join(' · ')}
              </T>
              <T size={14} color={C.body} style={{ marginTop: 6 }}>
                {k.groups.map((g) => g.name[lang]).join(', ')}
              </T>
            </Card>
          ))}
        </>
      )}

      <Title>{tp.lang}</Title>
      <View style={s.langs}>
        {(['ru', 'uz'] as const).map((l) => (
          <Pressable key={l} onPress={() => setLang(l)} style={[s.lang, lang === l && s.langOn]} accessibilityRole="button" accessibilityState={{ selected: lang === l }}>
            <T f="semibold" size={15} color={lang === l ? C.ink : C.muted}>
              {l === 'ru' ? 'Русский' : "O'zbekcha"}
            </T>
          </Pressable>
        ))}
      </View>

      <Title>{tp.centre}</Title>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Mark size={24} />
          <T f="displayBold" size={16} style={{ letterSpacing: 0.5 }}>
            AKSIOMA
          </T>
        </View>
        <T size={15} style={{ marginTop: 10 }}>
          {CENTRE.city[lang]}, {CENTRE.address[lang]}
        </T>
        <T size={14} color={C.muted}>
          {CENTRE.building[lang]}
        </T>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <Pill size="sm" tone="ink" onPress={() => Linking.openURL(`tel:${CENTRE.phone.replace(/\s/g, '')}`)} style={{ flex: 1 }}>
            {tp.call}
          </Pill>
          <Pill size="sm" tone="soft" onPress={() => Linking.openURL(`https://t.me/${CENTRE.telegram}`)} style={{ flex: 1 }}>
            {tp.telegram}
          </Pill>
        </View>
      </Card>

      <Pill tone="line" arrow={false} onPress={signOut} style={{ marginTop: 10 }}>
        {tp.logout}
      </Pill>
      <T size={12} color={C.faint} style={{ textAlign: 'center', marginTop: 6 }}>
        {tp.version}
      </T>
    </Screen>
  )
}

const s = StyleSheet.create({
  langs: { flexDirection: 'row', backgroundColor: C.soft, borderRadius: 999, padding: 4 },
  lang: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 999 },
  langOn: { backgroundColor: C.white },
})
