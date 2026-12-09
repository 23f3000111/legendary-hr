import { Link } from 'react-router-dom'
import { Panel, PanelHeader } from '../ui/Panel'
import { Avatar } from '../ui/Avatar'
import { Icon, type IconName } from '../ui/icons'
import { personOf, type Ctx } from '../../store/selectors'
import { upcoming } from '../../store/insights'
import { hoursByDay, hm } from '../../store/hours'
import { addDays, daysBetween, formatDay, formatShort } from '../../domain/dates'
import { STATE_NAME } from '../../data/stores'
import type { HrState, Person } from '../../domain/types'

export interface Message {
  key: string
  icon: IconName
  person?: Person
  title: string
  body?: string
  when?: string
  to?: string
  urgent?: boolean
}

export type MessageKind = 'joiners' | 'hours' | 'probation' | 'documents' | 'holidays' | 'birthdays'

/** The things worth knowing that need no decision: who joins next, the hours, what runs out, what is coming. */
export function homeMessages(s: HrState, ctx: Ctx, kinds: MessageKind[]): Message[] {
  const u = upcoming(s, ctx)
  const out: Message[] = []
  if (kinds.includes('joiners')) {
    for (const p of u.joiners) {
      out.push({
        key: `j-${p.id}`,
        icon: 'userPlus',
        person: p,
        title: `${p.name} joins on ${formatDay(p.joinedOn)}`,
        body: `${p.title}, ${p.town ?? 'head office'}. The joining checklist is under Joining & leaving.`,
        when: `In ${daysBetween(ctx.today, p.joinedOn)} days`,
        to: '/onboarding',
      })
    }
  }
  if (kinds.includes('hours')) {
    const promoters = s.people.filter((p) => p.role === 'promoter' && p.status !== 'left' && p.joinedOn <= ctx.today).map((p) => p.id)
    const days = hoursByDay(s, ctx, promoters, Array.from({ length: 7 }, (_, i) => addDays(ctx.today, i - 6)))
    const past = days.slice(0, 6).filter((d) => d.people > 0)
    const avg = past.length ? past.reduce((a, d) => a + d.minutes, 0) / past.length : 0
    const today = days[6]
    out.push({
      key: 'hours',
      icon: 'clock',
      title: `Hours at the counters: ${(avg / 60).toFixed(1)} h a day`,
      body: `A promoter's average day over the last six days.${today.people ? ` Today so far: ${hm(today.minutes)} on average, ${today.people} clocked in.` : ''}`,
      when: 'This week',
      to: '/attendance',
    })
  }
  if (kinds.includes('probation')) {
    for (const x of u.probation) {
      out.push({
        key: `p-${x.person.id}`,
        icon: 'shield',
        person: x.person,
        title: x.overdue ? `${x.person.name}'s probation ended ${formatShort(x.endsOn)}` : `${x.person.name}'s probation ends ${formatShort(x.endsOn)}`,
        body: x.overdue ? 'Not confirmed yet. Confirm the job or extend the probation.' : 'Book the review before then.',
        when: x.overdue ? 'Overdue' : `In ${daysBetween(ctx.today, x.endsOn)} days`,
        to: `/people/${x.person.id}`,
        urgent: x.overdue,
      })
    }
  }
  if (kinds.includes('documents')) {
    for (const d of u.papers) {
      const p = personOf(s, d.personId)
      const left = daysBetween(ctx.today, d.expiresOn!)
      out.push({
        key: `d-${d.id}`,
        icon: 'file',
        person: p,
        title: `${d.name} for ${p?.name} runs out ${formatShort(d.expiresOn!)}`,
        body: left <= 14 ? 'Without it there is no work airside. Renew it now.' : 'Renew it with MAHB before then.',
        when: `In ${left} days`,
        to: `/people/${d.personId}`,
        urgent: left <= 14,
      })
    }
  }
  if (kinds.includes('holidays')) {
    for (const h of u.holidays) {
      out.push({
        key: `h-${h.date}-${h.name}`,
        icon: 'sun',
        title: `${h.name}, ${formatDay(h.date)}`,
        body: h.states.length >= 6 ? 'A public holiday in every state.' : `A public holiday in ${h.states.map((st) => STATE_NAME[st]).join(', ')}.`,
        when: `In ${daysBetween(ctx.today, h.date)} days`,
      })
    }
  }
  if (kinds.includes('birthdays')) {
    for (const p of u.birthdays) {
      out.push({ key: `b-${p.id}`, icon: 'cake', person: p, title: `${p.name}'s birthday, ${formatShort(`${ctx.today.slice(0, 4)}${p.dateOfBirth.slice(4)}`)}`, body: 'Sample birthday.', to: `/people/${p.id}` })
    }
  }
  return out
}

/** A dark list of messages, like the bell's: something to read, nothing to decide. */
export function Messages({ items, title = 'Messages', meta = 'Worth knowing; nothing here needs a decision.' }: { items: Message[]; title?: string; meta?: string }) {
  return (
    <Panel dark className="h-full">
      <PanelHeader title={title} meta={meta} action={<span className="readout font-display text-[28px] font-light leading-none text-ink">{items.length}</span>} />
      <ul className="max-h-[520px] overflow-y-auto px-3 pb-3">
        {items.length === 0 && <li className="px-3 pb-3 text-[13px] text-ink-3">Nothing new.</li>}
        {items.map((m) => {
          const inner = (
            <span className="flex items-start gap-3 rounded-[18px] px-3 py-2.5 transition-colors hover:bg-sunken">
              {m.person ? (
                <Avatar person={m.person} size="md" />
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sunken text-ink-2">
                  <Icon name={m.icon} className="h-4 w-4" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] leading-snug text-ink">{m.title}</span>
                {m.body && <span className="mt-0.5 block text-[12px] leading-snug text-ink-3">{m.body}</span>}
              </span>
              {m.when && <span className={`shrink-0 text-[11.5px] ${m.urgent ? 'text-critical' : 'text-ink-3'}`}>{m.when}</span>}
            </span>
          )
          return <li key={m.key}>{m.to ? <Link to={m.to}>{inner}</Link> : inner}</li>
        })}
      </ul>
    </Panel>
  )
}
