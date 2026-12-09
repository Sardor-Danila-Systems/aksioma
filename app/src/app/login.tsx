/**
 * Login by phone: one question per screen. The number must belong to a parent or a student the desk added.
 * There is no SMS gateway in the demo, so the code arrives as a simulated SMS banner (tap it to fill the code).
 */
import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import Animated, { FadeInDown, FadeOutUp, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { CENTRE } from '@core/centre'
import { formatPhone, typePhone } from '@core/domain'
import { DEMO } from '@core/seed'
import { fill } from '@/i18n'
import { call, useApp } from '@/state'
import { C, F } from '@/theme'
import { Mark, Pill, T } from '@/ui'

export default function Login() {
  const { t, lang, setLang, signIn } = useApp()
  const tl = t.login
  const insets = useSafeAreaInsets()
  const [step, setStep] = useState<'phone' | 'code'>('phone')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sms, setSms] = useState<string | null>(null)
  const [wait, setWait] = useState(0)
  const codeInput = useRef<ComponentRef<typeof TextInput>>(null)
  const shake = useSharedValue(0)
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }))
  const digits = phone.replace(/\D/g, '')
  const full = `+998${digits}`

  useEffect(() => {
    if (wait <= 0) return
    const id = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(id)
  }, [wait])

  async function requestCode() {
    setError(null)
    if (digits.length !== 9) return setError(tl.invalid)
    setBusy(true)
    const r = await call<{ demoCode: string }>('/api/app/login', { body: { phone: full } })
    setBusy(false)
    if (!r.ok) return setError(r.error === 'phone_unknown' ? tl.unknown : r.error === 'network' ? tl.network : tl.invalid)
    setStep('code')
    setCode('')
    setWait(30)
    // the "SMS" arrives a moment later, like a real one
    setTimeout(() => setSms(r.data.demoCode), 1100)
    setTimeout(() => codeInput.current?.focus(), 350)
  }

  async function verify(value: string) {
    setBusy(true)
    const r = await call<{ token: string }>('/api/app/verify', { body: { phone: full, code: value } })
    setBusy(false)
    if (r.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
      setSms(null)
      return signIn(r.data.token)
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {})
    shake.set(withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(-7, { duration: 50 }), withTiming(7, { duration: 50 }), withTiming(0, { duration: 50 })))
    setError(r.error === 'code_expired' ? tl.expired : r.error === 'code_locked' ? tl.locked : r.error === 'network' ? tl.network : tl.wrong)
    setCode('')
  }

  function onCode(v: string) {
    const c = v.replace(/\D/g, '').slice(0, 4)
    setCode(c)
    setError(null)
    if (c.length === 4) verify(c)
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.chalk }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, paddingHorizontal: 24 }} keyboardShouldPersistTaps="handled">
        <View style={s.top}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Mark size={26} />
            <T f="displayBold" size={19} style={{ letterSpacing: 0.6 }}>
              AKSIOMA
            </T>
          </View>
          <View style={s.langs}>
            {(['ru', 'uz'] as const).map((l) => (
              <Pressable key={l} onPress={() => setLang(l)} style={[s.lang, lang === l && s.langOn]} accessibilityRole="button" accessibilityState={{ selected: lang === l }}>
                <T f="semibold" size={14} color={lang === l ? C.ink : C.muted}>
                  {l.toUpperCase()}
                </T>
              </Pressable>
            ))}
          </View>
        </View>

        {step === 'phone' ? (
          <Animated.View key="phone" entering={FadeInDown.duration(380)} style={{ flex: 1 }}>
            <T f="display" size={28} style={s.title}>
              {tl.title}
            </T>
            <T size={17} color={C.muted} style={{ marginTop: 10 }}>
              {tl.lead}
            </T>
            <View style={[s.field, error && { borderColor: C.bad }]}>
              <T f="mono" size={24} color={C.muted}>
                +998
              </T>
              <TextInput
                value={phone}
                onChangeText={(v) => {
                  setPhone(typePhone(v))
                  setError(null)
                }}
                placeholder="90 123 45 67"
                placeholderTextColor={C.faint}
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                autoComplete="tel"
                autoFocus
                accessibilityLabel={tl.phone}
                style={s.input}
                onSubmitEditing={requestCode}
              />
            </View>
            {error && (
              <T f="medium" size={15} color={C.bad} style={{ marginTop: 10 }}>
                {error}
              </T>
            )}
            {error === tl.unknown && (
              <Pressable onPress={() => Linking.openURL(`tel:${CENTRE.phone.replace(/\s/g, '')}`)} style={{ marginTop: 8 }}>
                <T f="semibold" size={15} style={{ textDecorationLine: 'underline' }}>
                  {tl.callCentre}
                </T>
              </Pressable>
            )}
            <Pill onPress={requestCode} busy={busy} disabled={digits.length !== 9} style={{ marginTop: 22 }}>
              {tl.getCode}
            </Pill>

            <View style={s.demo}>
              <T f="semibold" size={13} color={C.muted}>
                {tl.demo}
              </T>
              {[
                [DEMO.parent, tl.demoParent],
                [DEMO.student, tl.demoStudent],
                [DEMO.late, tl.demoLate],
              ].map(([phone, label]) => (
                <Pressable key={phone} onPress={() => setPhone(typePhone(phone))} style={s.demoRow} accessibilityRole="button">
                  <T f="mono" size={14}>
                    {formatPhone(phone).slice(5)}
                  </T>
                  <T size={14} color={C.muted}>
                    {label}
                  </T>
                </Pressable>
              ))}
            </View>
          </Animated.View>
        ) : (
          <Animated.View key="code" entering={FadeInDown.duration(380)} style={{ flex: 1 }}>
            <Pressable
              onPress={() => {
                setStep('phone')
                setSms(null)
                setError(null)
              }}
              style={{ alignSelf: 'flex-start', paddingVertical: 6 }}
            >
              <T f="medium" size={15} color={C.muted}>
                ← {tl.change}
              </T>
            </Pressable>
            <T f="display" size={28} style={[s.title, { marginTop: 18 }]}>
              {tl.codeTitle}
            </T>
            <T size={17} color={C.muted} style={{ marginTop: 10 }}>
              {fill(tl.codeLead, { phone: formatPhone(full) })}
            </T>
            <Pressable onPress={() => codeInput.current?.focus()} accessibilityLabel={tl.codeTitle}>
              <Animated.View style={[s.boxes, shakeStyle]}>
                {[0, 1, 2, 3].map((i) => (
                  <View key={i} style={[s.box, code.length === i && s.boxOn, error && { borderColor: C.bad }]}>
                    <T f="monoMedium" size={30}>
                      {code[i] ?? ''}
                    </T>
                  </View>
                ))}
              </Animated.View>
            </Pressable>
            <TextInput ref={codeInput} value={code} onChangeText={onCode} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="sms-otp" maxLength={4} style={s.hidden} caretHidden />
            {error && (
              <T f="medium" size={15} color={C.bad} style={{ marginTop: 14 }}>
                {error}
              </T>
            )}
            <Pressable disabled={wait > 0 || busy} onPress={requestCode} style={{ marginTop: 22 }}>
              <T f="medium" size={15} color={wait > 0 ? C.faint : C.ink} style={wait > 0 ? undefined : { textDecorationLine: 'underline' }}>
                {wait > 0 ? fill(tl.resendIn, { s: wait }) : tl.resend}
              </T>
            </Pressable>
          </Animated.View>
        )}
      </ScrollView>

      {sms && step === 'code' && (
        <Animated.View entering={FadeInDown.springify().damping(16)} exiting={FadeOutUp} style={[s.sms, { top: insets.top + 6 }]}>
          <Pressable
            onPress={() => {
              onCode(sms)
              setSms(null)
            }}
            style={s.smsInner}
            accessibilityRole="button"
          >
            <View style={s.smsIcon}>
              <Mark size={22} color={C.white} />
            </View>
            <View style={{ flex: 1 }}>
              <T f="semibold" size={13} color={C.muted}>
                {tl.smsFrom}
              </T>
              <T size={15}>{fill(tl.sms, { code: sms })}</T>
            </View>
          </Pressable>
        </Animated.View>
      )}
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 40 },
  langs: { flexDirection: 'row', backgroundColor: C.soft, borderRadius: 999, padding: 3 },
  lang: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  langOn: { backgroundColor: C.white },
  title: { lineHeight: 34, letterSpacing: -0.8 },
  field: { marginTop: 28, height: 66, borderRadius: 20, backgroundColor: C.white, borderWidth: 1, borderColor: C.rule2, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 10 },
  input: { flex: 1, fontFamily: F.mono, fontSize: 24, color: C.ink, height: '100%' },
  demo: { marginTop: 'auto', paddingTop: 36, gap: 2 },
  demoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.rule2 },
  boxes: { flexDirection: 'row', gap: 12, marginTop: 30 },
  box: { flex: 1, height: 74, borderRadius: 20, backgroundColor: C.white, borderWidth: 1, borderColor: C.rule2, alignItems: 'center', justifyContent: 'center' },
  boxOn: { borderColor: C.ink, borderWidth: 2 },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
  sms: { position: 'absolute', left: 10, right: 10 },
  smsInner: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.97)', borderRadius: 22, padding: 14, shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } },
  smsIcon: { width: 38, height: 38, borderRadius: 10, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
})
