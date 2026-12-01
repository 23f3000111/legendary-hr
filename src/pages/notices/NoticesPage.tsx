import { useEffect, useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Avatar } from '../../components/ui/Avatar'
import { Modal } from '../../components/ui/Modal'
import { Field, Select, TextArea, TextInput } from '../../components/ui/Field'
import { useAct } from '../../components/Decisions'
import { useData } from '../../store/useData'
import { useCan, useMe } from '../../store/useAuth'
import { personOf } from '../../store/selectors'
import { formatStamp } from '../../domain/dates'
import { TOWNS } from '../../data/stores'
import type { Audience, Person } from '../../domain/types'

export const audienceIncludes = (a: Audience, p: Person): boolean =>
  a === 'everyone' || (a === 'stores' ? p.role === 'promoter' : a === 'hq' ? p.role !== 'promoter' : p.town === a)

const AUDIENCE_LABEL = (a: Audience) =>
  a === 'everyone' ? 'Everyone' : a === 'stores' ? 'All promoters' : a === 'hq' ? 'Head office' : `${a} promoters`

/** Official notices, in place of the WhatsApp group for anything that must be read. */
export function NoticesPage() {
  const s = useData()
  const me = useMe()!
  const can = useCan()
  const act = useAct()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [audience, setAudience] = useState<Audience>('everyone')
  const [pinned, setPinned] = useState(false)
  const markRead = useData((x) => x.markRead)
  const mine = s.announcements
    .filter((a) => can.viewAll || audienceIncludes(a.audience, me))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.postedAt.localeCompare(a.postedAt))

  // Reading the page marks what was shown to this person as read.
  useEffect(() => {
    for (const a of mine) if (audienceIncludes(a.audience, me)) markRead(a.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine.length])

  const audienceSize = (a: Audience) => s.people.filter((p) => p.employee && p.status !== 'left' && audienceIncludes(a, p)).length

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        title="Notices"
        meta="What the company needs everyone to read, with who has read it."
        actions={
          can.post && can.canEdit && (
            <Button variant="primary" icon="megaphone" onClick={() => setOpen(true)}>
              Post a notice
            </Button>
          )
        }
      />
      {mine.map((a) => {
        const author = personOf(s, a.authorId)
        const readers = (s.reads[a.id] ?? []).length
        return (
          <Panel key={a.id} className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              {author && <Avatar person={author} size="sm" />}
              <span className="text-[12.5px] font-medium text-ink">{author?.name}</span>
              <span className="text-[11.5px] text-ink-3">{formatStamp(a.postedAt)}</span>
              {a.pinned && <Badge tone="active">Pinned</Badge>}
              <Badge tone="neutral">{AUDIENCE_LABEL(a.audience)}</Badge>
            </div>
            <h2 className="mt-3 font-display text-[17px] font-semibold text-ink">{a.title}</h2>
            <p className="mt-1.5 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-2">{a.body}</p>
            {(can.post || can.viewAll) && (
              <p className="mt-3 text-[11.5px] text-ink-3">
                Read by {readers} of {audienceSize(a.audience)}.
              </p>
            )}
          </Panel>
        )
      })}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Post a notice"
        subtitle="Everyone it is for gets a message in the app."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              icon="send"
              onClick={() => {
                if (act(s.post({ title, body, audience, pinned }), 'Notice posted.')) {
                  setOpen(false)
                  setTitle('')
                  setBody('')
                }
              }}
            >
              Post it
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Field label="Title">
            <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Christmas Day roster" />
          </Field>
          <Field label="Notice">
            <TextArea value={body} onChange={(e) => setBody(e.target.value)} className="min-h-[120px]" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="For">
              <Select value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
                <option value="everyone">Everyone</option>
                <option value="stores">All promoters</option>
                <option value="hq">Head office</option>
                {TOWNS.map((t) => (
                  <option key={t} value={t}>
                    {t} promoters
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Keep at the top">
              <Select value={pinned ? 'yes' : 'no'} onChange={(e) => setPinned(e.target.value === 'yes')}>
                <option value="no">No</option>
                <option value="yes">Yes, pin it</option>
              </Select>
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  )
}
