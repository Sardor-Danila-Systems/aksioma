/**
 * Paying the month's bill from the phone: pick Payme, Click or a card, confirm, done. In the demo no money moves;
 * the payment is recorded and the desk sees it in the CRM at once.
 */
import { useState } from 'react'
import { router, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Animated, { ZoomIn } from 'react-native-reanimated'
import * as Haptics from 'expo-haptics'
import Svg, { Path } from 'react-native-svg'
import { money } from '@core/domain'
import { fill } from '@/i18n'
import { useApp } from '@/state'
import { C } from '@/theme'
import { Display, Pill, T } from '@/ui'

type Method = 'payme' | 'click' | 'card'
const METHODS: { id: Method; dot: string }[] = [
  { id: 'payme', dot: '#33cccc' },
  { id: 'click', dot: '#0083ff' },
  { id: 'card', dot: C.ink },
]

export default function Checkout() {
  const { kid: kidId, next } = useLocalSearchParams<{ kid: string; next?: string }>()
  const { t, lang, state, act, toast } = useApp()
  const tp = t.pay
  const kid = state?.kids.find((k) => k.id === kidId)
  const [method, setMethod] = useState<Method>('payme')
  const [phase, setPhase] = useState<'pick' | 'busy' | 'done'>('pick')
  const [paid, setPaid] = useState(0)
  if (!state || !kid) return null
  const ahead = next === '1'
  const amount = ahead ? kid.groups.reduce((s, g) => s + g.price, 0) + kid.balance.total : kid.balance.total

  async function pay() {
    setPhase('busy')
    await new Promise((r) => setTimeout(r, 1100))
    const r = await act<{ amount: number }>({ type: 'pay', student: kid!.id, method, next: ahead })
    if (!r.ok) {
      setPhase('pick')
      toast(t.common.offline, 'bad')
      return
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
    setPaid(r.data.amount)
    setPhase('done')
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 28, gap: 16 }}>
      {phase !== 'done' ? (
        <>
          <T f="medium" size={14} color={C.muted}>
            {kid.name}
          </T>
          <Display size={32}>{money(amount, lang)}</Display>
          <T f="semibold" size={15} style={{ marginTop: 6 }}>
            {tp.method}
          </T>
          <View style={{ gap: 10 }}>
            {METHODS.map((m) => {
              const on = method === m.id
              return (
                <Pressable key={m.id} onPress={() => setMethod(m.id)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={[s.method, on && s.methodOn]}>
                  <View style={[s.logo, { backgroundColor: m.dot }]} />
                  <T f="semibold" size={16} style={{ flex: 1 }}>
                    {m.id === 'card' ? tp.card : m.id === 'payme' ? 'Payme' : 'Click'}
                  </T>
                  <View style={[s.radio, on && s.radioOn]}>{on && <View style={s.radioDot} />}</View>
                </Pressable>
              )
            })}
          </View>
          <Pill onPress={pay} busy={phase === 'busy'} style={{ marginTop: 8 }}>
            {phase === 'busy' ? tp.processing : fill(tp.payBtn, { amount: money(amount, lang) })}
          </Pill>
          <T size={13} color={C.muted} style={{ textAlign: 'center' }}>
            {tp.demo}
          </T>
        </>
      ) : (
        <View style={{ alignItems: 'center', paddingTop: 30, gap: 14 }}>
          <Animated.View entering={ZoomIn.springify().damping(9).stiffness(180)} style={s.check}>
            <Svg width={44} height={44} viewBox="0 0 24 24">
              <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={C.white} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          </Animated.View>
          <Display size={28}>{tp.success}</Display>
          <T f="monoMedium" size={18}>
            {money(paid, lang)}
          </T>
          <T size={15} color={C.body} style={{ textAlign: 'center', maxWidth: 300 }}>
            {tp.successText}
          </T>
          <Pill tone="ink" onPress={() => router.back()} style={{ alignSelf: 'stretch', marginTop: 10 }}>
            {tp.done}
          </Pill>
        </View>
      )}
    </ScrollView>
  )
}

const s = StyleSheet.create({
  method: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: C.rule2 },
  methodOn: { borderColor: C.ink, borderWidth: 2 },
  logo: { width: 34, height: 34, borderRadius: 10 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: C.rule2, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: C.ink },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: C.ink },
  check: { width: 92, height: 92, borderRadius: 46, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
})
