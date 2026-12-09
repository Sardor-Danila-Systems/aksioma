import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import { C } from './theme'

/** Live signal: a red dot with a slow breathing ring (a lesson that is on right now). */
export function LiveDot() {
  const p = useSharedValue(0)
  useEffect(() => {
    p.set(withRepeat(withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }), -1, false))
  }, [p])
  const ring = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - p.get()), transform: [{ scale: 1 + p.get() * 1.4 }] }))
  return (
    <View style={s.wrap}>
      <Animated.View style={[s.ring, ring]} />
      <View style={s.dot} />
    </View>
  )
}

const s = StyleSheet.create({
  wrap: { width: 12, height: 12, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 12, height: 12, borderRadius: 6, backgroundColor: C.red },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.red },
})
