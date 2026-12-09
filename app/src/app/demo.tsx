/**
 * Demo shortcut for presentations and screenshots: aksioma://demo?phone=901112233 signs in with that demo phone
 * (the server hands out the one-time code in demo mode, so no typing is needed).
 */
import { useEffect } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { call, useApp } from '@/state'
import { C } from '@/theme'

export default function Demo() {
  const { phone } = useLocalSearchParams<{ phone?: string }>()
  const { signIn } = useApp()
  useEffect(() => {
    const p = `+998${String(phone ?? '901112233').replace(/\D/g, '').slice(-9)}`
    ;(async () => {
      const a = await call<{ demoCode: string }>('/api/app/login', { body: { phone: p } })
      if (!a.ok) return router.replace('/login')
      const b = await call<{ token: string }>('/api/app/verify', { body: { phone: p, code: a.data.demoCode } })
      if (!b.ok) return router.replace('/login')
      await signIn(b.data.token)
      router.replace('/')
    })()
  }, [phone, signIn])
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.chalk }}>
      <ActivityIndicator color={C.ink} />
    </View>
  )
}
