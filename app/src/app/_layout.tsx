import { useEffect } from 'react'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SplashScreen from 'expo-splash-screen'
import { useFonts } from 'expo-font'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Unbounded_500Medium, Unbounded_600SemiBold, Unbounded_700Bold } from '@expo-google-fonts/unbounded'
import { GolosText_400Regular, GolosText_500Medium, GolosText_600SemiBold, GolosText_700Bold } from '@expo-google-fonts/golos-text'
import { JetBrainsMono_400Regular, JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono'
import { AppProvider, useApp } from '@/state'
import { C } from '@/theme'

SplashScreen.preventAutoHideAsync()

export default function Root() {
  const [loaded] = useFonts({
    Unbounded_500Medium,
    Unbounded_600SemiBold,
    Unbounded_700Bold,
    GolosText_400Regular,
    GolosText_500Medium,
    GolosText_600SemiBold,
    GolosText_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
  })
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Nav loaded={loaded} />
      </AppProvider>
    </SafeAreaProvider>
  )
}

const sheet = { presentation: 'formSheet' as const, sheetGrabberVisible: true, sheetCornerRadius: 28, contentStyle: { backgroundColor: C.chalk } }

function Nav({ loaded }: { loaded: boolean }) {
  const { ready, token } = useApp()
  useEffect(() => {
    if (loaded && ready) SplashScreen.hideAsync()
  }, [loaded, ready])
  if (!loaded || !ready) return null
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.chalk } }}>
        <Stack.Protected guard={!!token}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="lesson/[id]" options={{ ...sheet, sheetAllowedDetents: [0.7, 0.95] }} />
          <Stack.Screen name="checkout" options={{ ...sheet, sheetAllowedDetents: [0.9] }} />
        </Stack.Protected>
        <Stack.Protected guard={!token}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Screen name="demo" />
      </Stack>
    </>
  )
}
