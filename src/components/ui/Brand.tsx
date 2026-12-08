/**
 * Legendary's own marks, the artwork the client supplied (via the CRM):
 *
 *   logo-legendary.png   the name in their lettering, the crown on the L
 *   icon-perfume.png     the perfume bottle, their short form
 *
 * Both are white on transparent, so here they are used as masks and filled
 * with the app's own colours: the bottle in honey on an ink disc, the name in ink.
 */

const asset = (name: string) => `${import.meta.env.BASE_URL}${name}`

const masked = (name: string) => {
  const mask = `url("${asset(name)}") center / contain no-repeat`
  return { WebkitMask: mask, mask }
}

export function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1E1B16] ${className}`}
    >
      <span className="block h-[56%] w-[40%] bg-honey" style={masked('icon-perfume.png')} />
    </span>
  )
}

/** The name in Legendary's lettering: ink on the light room, or white on a dark card. */
export function BrandLogo({ className = 'w-[120px]', tone = 'ink' }: { className?: string; tone?: 'white' | 'ink' | 'theme' }) {
  if (tone === 'white') {
    return <img src={asset('logo-legendary.png')} alt="Legendary" draggable={false} className={`block h-auto select-none ${className}`} />
  }
  return (
    <span
      role="img"
      aria-label="Legendary"
      className={`block aspect-[1400/206] bg-[#1E1B16] ${className}`}
      style={masked('logo-legendary.png')}
    />
  )
}
