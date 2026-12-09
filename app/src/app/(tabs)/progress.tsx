/** Progress: attendance over two months and every test, per group, as a curve from the entry diagnostic. */
import { useWindowDimensions, View } from 'react-native'
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg'
import { dateLong, formatScore, pct, scoreShare } from '@core/domain'
import { MARK } from '@core/i18n'
import { fill } from '@/i18n'
import { Screen, SubjectDot, Title } from '@/parts'
import { useApp } from '@/state'
import { C, F } from '@/theme'
import { Card, Display, MarkCell, T } from '@/ui'

export default function Progress() {
  const { t, lang, state, kid } = useApp()
  const { width } = useWindowDimensions()
  if (!state || !kid) return <Screen title={t.progress.title}>{null}</Screen>
  const tp = t.progress
  const W = width - 36 - 36
  const H = 150
  return (
    <Screen title={tp.title}>
      <Card>
        <T f="semibold" size={16}>
          {tp.attendance}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14, marginTop: 8 }}>
          <Display size={38}>{kid.att.rate === null ? '—' : pct(kid.att.rate)}</Display>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 12 }}>
          {(['present', 'late', 'absent', 'excused'] as const).map((m) => (
            <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <MarkCell mark={m} lang={lang} size={22} />
              <T size={14} color={C.body}>
                {MARK[m][lang]} · {kid.att[m]}
              </T>
            </View>
          ))}
        </View>
      </Card>

      <Title>{tp.tests}</Title>
      {kid.groups.map((g) => {
        const list = kid.tests.filter((x) => x.group === g.id)
        if (!list.length)
          return (
            <Card key={g.id}>
              <T f="semibold" size={16}>
                {g.name[lang]}
              </T>
              <T color={C.muted} style={{ marginTop: 4 }}>
                {tp.none}
              </T>
            </Card>
          )
        const scale = list[0].scale
        const shares = list.map((x) => scoreShare(x.value, scale))
        const lo = Math.max(0, Math.min(...shares) - 0.06)
        const hi = Math.min(1, Math.max(...shares) + 0.06)
        const xs = (i: number) => 14 + (i * (W - 28)) / Math.max(1, list.length - 1)
        const ys = (v: number) => H - 22 - ((scoreShare(v, scale) - lo) / Math.max(0.05, hi - lo)) * (H - 46)
        const first = list[0]
        const lastT = list[list.length - 1]
        const growth = scoreShare(lastT.value, scale) - scoreShare(first.value, scale)
        return (
          <Card key={g.id}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <SubjectDot subject={g.subject} />
              <T f="semibold" size={16} style={{ flex: 1 }}>
                {g.name[lang]}
              </T>
              <T f="semibold" size={13} color={growth >= 0 ? C.ok : C.bad}>
                {fill(tp.growth, { d: `${growth >= 0 ? '+' : '−'}${scale === 'pct' ? Math.round(Math.abs(growth) * 100) : scale === 'sat' ? Math.round(Math.abs(growth) * 1200) : (Math.abs(growth) * 9).toFixed(1)}` })}
              </T>
            </View>
            <Svg width={W} height={H} style={{ marginTop: 10 }}>
              {[0.25, 0.5, 0.75].map((f) => (
                <Line key={f} x1={0} x2={W} y1={H - 22 - f * (H - 46)} y2={H - 22 - f * (H - 46)} stroke={C.rule} strokeDasharray="3 5" />
              ))}
              <Path d={list.map((x, i) => `${i ? 'L' : 'M'}${xs(i)},${ys(x.value)}`).join(' ')} stroke={C.ink} strokeWidth={2.2} fill="none" strokeLinejoin="round" />
              {list.map((x, i) => (
                <Circle key={x.id} cx={xs(i)} cy={ys(x.value)} r={i === list.length - 1 ? 6 : 4.5} fill={x.kind === 'diag' ? C.white : i === list.length - 1 ? C.red : C.ink} stroke={i === list.length - 1 ? C.red : C.ink} strokeWidth={1.8} />
              ))}
              <SvgText x={xs(list.length - 1)} y={ys(lastT.value) - 12} fontSize={12} fontFamily={F.monoMedium} fill={C.ink} textAnchor="end">
                {formatScore(lastT.value, scale)}
              </SvgText>
            </Svg>
            <View style={{ marginTop: 6, gap: 10 }}>
              {list
                .slice()
                .reverse()
                .slice(0, 4)
                .map((x) => (
                  <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <T size={14} lines={1}>
                        {x.kind === 'diag' ? tp.diag : x.title[lang]}
                      </T>
                      <T size={12} color={C.muted}>
                        {dateLong(x.at, lang)}
                        {x.avg !== null ? ` · ${fill(tp.avg, { v: formatScore(x.avg, scale) })}` : ''}
                      </T>
                    </View>
                    <T f="monoMedium" size={15}>
                      {formatScore(x.value, scale)}
                    </T>
                  </View>
                ))}
            </View>
          </Card>
        )
      })}
    </Screen>
  )
}
