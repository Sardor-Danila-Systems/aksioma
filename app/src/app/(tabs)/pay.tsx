/** Money: what is owed and by when, monthly bills, payments; paying opens the checkout sheet (Payme, Click, card). */
import { router } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { dateLong, money, monthName, owed } from '@core/domain'
import { PAY } from '@core/i18n'
import { fill } from '@/i18n'
import { Screen, Title } from '@/parts'
import { useApp } from '@/state'
import { C } from '@/theme'
import { Card, Display, Pill, T } from '@/ui'

export default function Pay() {
  const { t, lang, state, kid } = useApp()
  if (!state || !kid) return <Screen title={t.pay.title}>{null}</Screen>
  const tp = t.pay
  const bal = kid.balance
  return (
    <Screen title={tp.title}>
      <Card style={bal.overdue > 0 ? { borderColor: '#f0c2bd', backgroundColor: C.badBg } : undefined}>
        <T f="semibold" size={14} color={bal.overdue > 0 ? C.bad : C.muted}>
          {bal.overdue > 0 ? tp.overdue : bal.total > 0 ? tp.due : tp.nothing}
        </T>
        {bal.total > 0 ? (
          <>
            <Display size={34} color={bal.overdue > 0 ? C.bad : C.ink} style={{ marginTop: 6 }}>
              {money(bal.total, lang)}
            </Display>
            {bal.dueAt && (
              <T size={14} color={C.muted} style={{ marginTop: 4 }}>
                {fill(tp.dueBy, { date: dateLong(bal.dueAt, lang) })}
              </T>
            )}
            <Pill onPress={() => router.push({ pathname: '/checkout', params: { kid: kid.id } })} style={{ marginTop: 16 }}>
              {fill(tp.payBtn, { amount: money(bal.total, lang) })}
            </Pill>
          </>
        ) : (
          <>
            <T size={15} color={C.body} style={{ marginTop: 6 }}>
              {tp.nothingText}
            </T>
            <Pill tone="line" size="md" onPress={() => router.push({ pathname: '/checkout', params: { kid: kid.id, next: '1' } })} style={{ marginTop: 14 }}>
              {tp.ahead}
            </Pill>
          </>
        )}
      </Card>

      <Title>{tp.invoices}</Title>
      <View style={s.list}>
        {kid.invoices.map((i) => {
          const g = kid.groups.find((x) => x.id === i.group)
          const due = owed(i)
          return (
            <View key={i.id} style={s.row}>
              <View style={{ flex: 1 }}>
                <T f="semibold" size={15}>
                  {monthName(i.month, lang)} {Math.floor(i.month / 100)}
                </T>
                <T size={13} color={C.muted} lines={1}>
                  {g?.name[lang] ?? ''}
                </T>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <T f="mono" size={14}>
                  {money(i.amount, lang)}
                </T>
                <T f="semibold" size={12.5} color={due > 0 ? C.bad : C.ok}>
                  {due > 0 ? tp.unpaid : tp.paid}
                </T>
              </View>
            </View>
          )
        })}
      </View>

      <Title>{tp.history}</Title>
      <View style={s.list}>
        {kid.payments.map((p) => (
          <View key={p.id} style={s.row}>
            <View style={{ flex: 1 }}>
              <T f="semibold" size={15}>
                {PAY[p.method][lang]}
              </T>
              <T size={13} color={C.muted}>
                {dateLong(p.at, lang)}
              </T>
            </View>
            <T f="monoMedium" size={14}>
              {money(p.amount, lang)}
            </T>
          </View>
        ))}
      </View>
    </Screen>
  )
}

const s = StyleSheet.create({
  list: { backgroundColor: C.white, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, borderColor: C.rule2, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.rule },
})
