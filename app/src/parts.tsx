/** Pieces shared by the tabs: the screen frame, the child switcher, section titles. */
import { useEffect, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLocalSearchParams } from 'expo-router'
import { firstName, gradeLabel } from '@core/domain'
import { useApp } from './state'
import { C } from './theme'
import { Display, T } from './ui'

export function Screen({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.chalk }} contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 110, paddingHorizontal: 18, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 2 }}>
        <Display size={27} style={{ flexShrink: 1 }}>
          {title}
        </Display>
        {right}
      </View>
      <KidSwitch />
      {children}
    </ScrollView>
  )
}

/** Parents with more than one child at the centre switch between them here. */
export function KidSwitch() {
  const { state, kid, setKid, lang } = useApp()
  // links from notifications and the demo script can open a screen on a given child: /pay?kid=s-madina
  const { kid: wanted } = useLocalSearchParams<{ kid?: string }>()
  useEffect(() => {
    if (wanted) setKid(wanted)
  }, [wanted, setKid])
  if (!state || state.kids.length < 2 || !kid) return null
  return (
    <View style={s.switch} accessibilityRole="tablist">
      {state.kids.map((k) => {
        const on = k.id === kid.id
        return (
          <Pressable key={k.id} onPress={() => setKid(k.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[s.kid, on && s.kidOn]}>
            <T f="semibold" size={15} color={on ? C.ink : C.muted} lines={1}>
              {firstName(k.name)}
            </T>
            <T size={12} color={on ? C.muted : C.faint} lines={1}>
              {gradeLabel(k.grade, lang)}
            </T>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Title({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, marginBottom: -2 }}>
      <T f="semibold" size={17}>
        {children}
      </T>
      {right}
    </View>
  )
}

export function SubjectDot({ subject }: { subject: 'math' | 'english' }) {
  return <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: subject === 'math' ? C.red : C.info }} />
}

const s = StyleSheet.create({
  switch: { flexDirection: 'row', backgroundColor: C.soft, borderRadius: 20, padding: 4, gap: 4 },
  kid: { flex: 1, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16 },
  kidOn: { backgroundColor: C.white, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
})


