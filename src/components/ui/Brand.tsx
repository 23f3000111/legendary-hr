/**
 * Legendary's own marks, the artwork the client supplied (via the CRM):
 *
 *   logo-legendary.png   the name in their lettering, the crown on the L
 *   icon-perfume.png     the perfume bottle, their short form
 *
 * Both are white on transparent. In HR the bottle sits on teal, where the
 * CRM's sits on blue: the same family, told apart at a glance.
 */

const asset = (name: string) => `${import.meta.env.BASE_URL}${name}`

export function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-grad-mark shadow-glow ring-1 ring-white/30 ${className}`}
    >
      <img src={asset('icon-perfume.png')} alt="" draggable={false} className="relative h-[54%] w-auto select-none" />
    </span>
  )
}

/** The name in Legendary's lettering. `theme` fills it with the command gradient on a light page. */
export function BrandLogo({ className = 'w-[120px]', tone = 'white' }: { className?: string; tone?: 'white' | 'theme' }) {
  const src = asset('logo-legendary.png')
  if (tone === 'white') {
    return <img src={src} alt="Legendary" draggable={false} className={`block h-auto select-none ${className}`} />
  }
  const mask = `url("${src}") center / contain no-repeat`
  return (
    <span
      role="img"
      aria-label="Legendary"
      className={`block aspect-[1400/206] bg-grad-command ${className}`}
      style={{ WebkitMask: mask, mask }}
    />
  )
}
