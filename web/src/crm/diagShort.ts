import type { Diag, Lang } from '@core/types'

/** "диагностика 3/5" for compact rows. */
export const DIAG_SHORT = (d: Diag, lang: Lang) => `${lang === 'ru' ? 'диагностика' : 'diagnostika'} ${d.score}/${d.total}`
