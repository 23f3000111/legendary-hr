import { useEffect, useRef, useState } from 'react'
import { Modal } from './ui/Modal'
import { Button } from './ui/Button'
import { Icon } from './ui/icons'
import { Badge } from './ui/Badge'
import { Avatar } from './ui/Avatar'
import { useAct } from './Decisions'
import { useData } from '../store/useData'
import { cellOf, dayOf, planOf, storeName, type Ctx } from '../store/selectors'
import { shiftOf } from '../data/stores'
import { clockToMin, formatClock, minToClock } from '../domain/dates'
import { workedMinutes } from '../domain/attendance'
import { Dial, DialCard, RoundAction } from './bento/Dial'
import { LEAVE_TYPES } from '../domain/leave'
import type { Person } from '../domain/types'

/** Takes a small square photo from the front camera, or reports why it cannot. */
function Selfie({ onTaken, onSkip }: { onTaken: (dataUrl: string) => void; onSkip: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let stream: MediaStream | null = null
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This device has no camera the app can use.')
      return
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user', width: 480, height: 480 }, audio: false })
      .then((s) => {
        stream = s
        if (video.current) {
          video.current.srcObject = s
          void video.current.play()
          setReady(true)
        }
      })
      .catch(() => setError('The camera was not allowed. Allow it in the browser, or clock in without a photo for now.'))
    return () => stream?.getTracks().forEach((t) => t.stop())
  }, [])

  const take = () => {
    const v = video.current
    if (!v) return
    const size = 160
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    const side = Math.min(v.videoWidth, v.videoHeight)
    ctx.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, size, size)
    onTaken(canvas.toDataURL('image/jpeg', 0.7))
  }

  return (
    <div className="space-y-3">
      <div className="relative mx-auto aspect-square w-full max-w-[280px] overflow-hidden rounded-3xl bg-ink/90">
        {error ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-[12.5px] text-white/80">
            <Icon name="camera" className="h-7 w-7 text-white/60" />
            {error}
          </div>
        ) : (
          <video ref={video} playsInline muted className="h-full w-full scale-x-[-1] object-cover" />
        )}
        <span className="pointer-events-none absolute inset-6 rounded-full border-2 border-white/40" />
      </div>
      <div className="flex justify-center gap-2">
        {error ? (
          <Button variant="primary" onClick={onSkip}>
            Clock in without a photo
          </Button>
        ) : (
          <Button variant="primary" icon="camera" onClick={take} disabled={!ready}>
            Take the photo and clock in
          </Button>
        )}
      </div>
    </div>
  )
}

/** Today's shift and the one button that matters: clock in, then clock out. */
export function ClockCard({ person, ctx }: { person: Person; ctx: Ctx }) {
  const s = useData()
  const act = useAct()
  const [taking, setTaking] = useState(false)
  const cell = cellOf(s, person.id, ctx.today)
  const plan = planOf(s, person.id, ctx.today)
  const day = dayOf(s, person.id, ctx.today, ctx)
  const where = plan ? storeName(plan.place) : null

  let title = 'Nothing planned today'
  let detail = ''
  if (cell.kind === 'shift') {
    const sh = shiftOf(cell.storeId, cell.shift)
    title = `${storeName(cell.storeId)}, ${sh?.label.toLowerCase()} shift`
    detail = `${formatClock(sh!.start)} to ${formatClock(sh!.end)}, an hour's break`
  } else if (cell.kind === 'office') {
    title = person.pattern === 'warehouse' ? 'At the warehouse' : 'At head office'
    detail = `${formatClock(cell.start)} to ${formatClock(cell.end)}`
  } else if (cell.kind === 'rest') {
    title = 'Your rest day'
    detail = 'Enjoy it. Nothing to clock today.'
  } else if (cell.kind === 'leave') {
    title = `${LEAVE_TYPES[cell.type].label}${cell.pending ? ', MC with Kelly' : ''}`
    detail = 'Rest well. Nothing to clock today.'
  } else if (cell.kind === 'off') {
    title = cell.reason === 'holiday' ? cell.holiday ?? 'Public holiday' : cell.reason === 'removed' ? 'Off the roster today' : 'Weekend'
    detail = 'Nothing to clock today.'
  }

  const holiday = cell.kind === 'shift' ? cell.holiday : undefined
  const canClock = person.clocks && !!plan
  const state = !day?.in ? 'out' : day.out ? 'done' : 'in'

  return (
    <section className="relative overflow-hidden rounded-3xl bg-primary p-[1px] shadow-tile">
      <div className="rounded-[23px] bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-medium text-honey-ink">Today</p>
            <h2 className="mt-1 font-display text-[22px] font-semibold leading-tight text-ink sm:text-[26px]">{title}</h2>
            {detail && <p className="mt-1 text-[13px] text-ink-2">{detail}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {holiday && (
                <Badge tone="info" icon="sun">
                  {holiday}: earns a replacement day
                </Badge>
              )}
              {cell.kind === 'shift' && cell.restDay && <Badge tone="warn">On your rest day: an extra day's wages</Badge>}
              {cell.kind === 'shift' && cell.edited && <Badge tone="neutral" icon="pencil">Changed by Kelly</Badge>}
            </div>
          </div>
          {day?.photo && <Avatar person={person} size="xl" photo={day.photo} presence={state === 'in' ? 'in' : 'done'} />}
        </div>

        {canClock && (
          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-line pt-5">
            {state === 'out' && (
              <Button variant="primary" icon="fingerprint" className="h-12 px-6 text-[15px]" onClick={() => setTaking(true)}>
                Clock in
              </Button>
            )}
            {state === 'in' && (
              <Button
                variant="primary"
                icon="logout"
                className="h-12 px-6 text-[15px]"
                onClick={() => act(s.clockOut(), `Clocked out at ${where}.`)}
              >
                Clock out
              </Button>
            )}
            <div className="min-w-0 text-[12.5px]">
              {state === 'out' && <p className="text-ink-2">Not clocked in yet.</p>}
              {state === 'in' && (
                <p className="text-ink">
                  In since <span className="readout font-semibold">{formatClock(day!.in!)}</span>
                  {day!.lateMin > 0 && <span className="text-warn">, {day!.lateMin} minutes late</span>}.
                </p>
              )}
              {state === 'done' && (
                <p className="text-ink">
                  In at <span className="readout font-semibold">{formatClock(day!.in!)}</span>, out at{' '}
                  <span className="readout font-semibold">{formatClock(day!.out!)}</span>.
                  {day!.otMin > 0 && ` ${day!.otMin / 60} h of overtime goes to Kelly.`}
                </p>
              )}
              <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-ink-3">
                <Icon name="pin" className="h-3 w-3" />
                Checks you are at {where}. Simulated in this demo.
              </p>
            </div>
          </div>
        )}
        {!person.clocks && person.employee && (
          <p className="mt-4 border-t border-line pt-4 text-[12.5px] text-ink-3">Leadership does not clock in.</p>
        )}
      </div>

      <Modal open={taking} onClose={() => setTaking(false)} title={`Clock in at ${where}`} subtitle="A photo at the counter, so nobody can clock in for someone else.">
        {taking && (
          <Selfie
            onTaken={(photo) => {
              if (act(s.clockIn(photo), `Clocked in at ${where}.`)) setTaking(false)
            }}
            onSkip={() => {
              if (act(s.clockIn(), `Clocked in at ${where}.`)) setTaking(false)
            }}
          />
        )}
      </Modal>
    </section>
  )
}

const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')

/**
 * Today's shift as a dial, the way the client's reference showed a time
 * tracker: the honey arc is the share of the shift done, the middle is the
 * time at work, and the black button clocks in (with a selfie) or out.
 */
export function ClockDial({ person, ctx }: { person: Person; ctx: Ctx }) {
  const s = useData()
  const act = useAct()
  const [taking, setTaking] = useState(false)
  const cell = cellOf(s, person.id, ctx.today)
  const plan = planOf(s, person.id, ctx.today)
  const day = dayOf(s, person.id, ctx.today, ctx)
  const where = plan ? storeName(plan.place) : null

  let title = 'Nothing planned today'
  let detail = ''
  if (cell.kind === 'shift') {
    const sh = shiftOf(cell.storeId, cell.shift)
    title = `${storeName(cell.storeId)}, ${sh?.label.toLowerCase()} shift`
    detail = `${formatClock(sh!.start)} to ${formatClock(sh!.end)}`
  } else if (cell.kind === 'office') {
    title = person.pattern === 'warehouse' ? 'At the warehouse' : 'At head office'
    detail = `${formatClock(cell.start)} to ${formatClock(cell.end)}`
  } else if (cell.kind === 'rest') title = 'Your rest day'
  else if (cell.kind === 'leave') title = `${LEAVE_TYPES[cell.type].label}${cell.pending ? ', MC with Kelly' : ''}`
  else if (cell.kind === 'off') title = cell.reason === 'holiday' ? (cell.holiday ?? 'Public holiday') : cell.reason === 'removed' ? 'Off the roster today' : 'Weekend'

  const canClock = person.clocks && !!plan
  const state = !day?.in ? 'out' : day.out ? 'done' : 'in'
  const worked = day ? workedMinutes(day, ctx.nowMin) : 0
  const paid = plan ? plan.paidHours * 60 : 0

  let centre: string
  let caption: string
  let fraction: number
  if (!person.clocks) {
    centre = formatClock(minToClock(ctx.nowMin)).replace(/ (am|pm)$/, '')
    caption = 'Leadership does not clock in'
    fraction = ctx.nowMin / (24 * 60)
  } else if (state === 'out') {
    centre = plan ? formatClock(plan.start).replace(/ (am|pm)$/, '') : 'Off'
    caption = plan ? (ctx.nowMin < clockToMin(plan.start) ? 'your shift starts' : 'not clocked in yet') : 'nothing to clock today'
    fraction = 0
  } else {
    centre = `${pad(worked / 60)}:${pad(worked % 60)}`
    caption = state === 'in' ? `at work since ${formatClock(day!.in!)}` : `worked, out at ${formatClock(day!.out!)}`
    fraction = paid ? Math.min(1, worked / paid) : 0
  }

  const late = state !== 'out' && day!.lateMin > 0 ? ` ${day!.lateMin} minutes late.` : ''
  const ot = state === 'done' && day!.otMin > 0 ? ` ${day!.otMin / 60} h of overtime goes to Kelly.` : ''
  const extras = [
    cell.kind === 'shift' && cell.holiday ? `${cell.holiday}: earns a replacement day.` : '',
    cell.kind === 'shift' && cell.restDay ? 'On your rest day: an extra day’s wages.' : '',
    cell.kind === 'shift' && cell.edited ? 'Changed by Kelly.' : '',
  ].filter(Boolean)

  return (
    <>
      <DialCard
        title="Today"
        to="/me/roster"
        toLabel="My roster"
        dial={<Dial fraction={fraction} centre={centre} caption={caption} label={`${title}. ${caption}`} />}
        foot={
          <>
            <span className="block text-[13px] text-ink">{title}</span>
            <span className="block">
              {detail}
              {late}
              {ot}
            </span>
            {extras.length > 0 && <span className="block text-honey-ink">{extras.join(' ')}</span>}
            {canClock && state !== 'done' && (
              <span className="mt-0.5 flex items-center gap-1 text-[11.5px]">
                <Icon name="pin" className="h-3 w-3" />
                Checks you are at {where}. Simulated here.
              </span>
            )}
          </>
        }
        action={
          canClock && state === 'out' ? (
            <RoundAction onClick={() => setTaking(true)} label="Clock in" icon="fingerprint" />
          ) : canClock && state === 'in' ? (
            <RoundAction onClick={() => act(s.clockOut(), `Clocked out at ${where}.`)} label="Clock out" icon="logout" />
          ) : undefined
        }
      />
      <Modal open={taking} onClose={() => setTaking(false)} title={`Clock in at ${where}`} subtitle="A photo at the counter, so nobody can clock in for someone else.">
        {taking && (
          <Selfie
            onTaken={(photo) => {
              if (act(s.clockIn(photo), `Clocked in at ${where}.`)) setTaking(false)
            }}
            onSkip={() => {
              if (act(s.clockIn(), `Clocked in at ${where}.`)) setTaking(false)
            }}
          />
        )}
      </Modal>
    </>
  )
}
