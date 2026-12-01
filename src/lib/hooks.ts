import { useEffect, useState } from 'react'
import { nowMinutesMY, todayMY } from '../domain/dates'
import { useAuth } from '../store/useAuth'
import type { Ctx } from '../store/selectors'

/** Malaysia's date and minute, moving on every half minute. */
export function useNow(): { today: string; nowMin: number } {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    const onShow = () => document.visibilityState === 'visible' && setNow(new Date())
    document.addEventListener('visibilitychange', onShow)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onShow)
    }
  }, [])
  return { today: todayMY(now), nowMin: nowMinutesMY(now) }
}

/** Who is looking, and when: what every selector needs. */
export function useCtx(): Ctx {
  const { today, nowMin } = useNow()
  const viewerId = useAuth((s) => s.userId)
  return { today, nowMin, viewerId }
}

export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`

/** Hours from minutes, the way a timesheet says them: 1.5 h. */
export const hoursOf = (minutes: number): string => {
  const h = minutes / 60
  return `${Number.isInteger(h) ? h : h.toFixed(1)} h`
}
