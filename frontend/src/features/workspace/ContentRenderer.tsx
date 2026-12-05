import type { Block, InlinePart } from '../../lib/content'
import type { UnitImage } from '../../lib/types'

function Inline({
  parts,
  seg,
  activeSeg,
  activeWord,
}: {
  parts: InlinePart[]
  seg: number
  activeSeg: number
  activeWord: number
}) {
  const isActive = seg === activeSeg
  let wordCounter = 0
  return (
    <>
      {parts.map((part, partIndex) => {
        const tokens = part.text.split(/(\s+)/).filter((token) => token.length > 0)
        const rendered = tokens.map((token, tokenIndex) => {
          if (/^\s+$/.test(token)) return <span key={`s${tokenIndex}`}>{token}</span>
          const index = wordCounter++
          const active = isActive && index === activeWord
          return (
            <span key={`w${tokenIndex}`} className={active ? 'word-active' : undefined}>
              {token}
            </span>
          )
        })
        if (part.bold) return <strong key={partIndex}>{rendered}</strong>
        if (part.italic) return <em key={partIndex}>{rendered}</em>
        return <span key={partIndex}>{rendered}</span>
      })}
    </>
  )
}

export function ContentRenderer({
  blocks,
  activeSeg = -1,
  activeWord = -1,
  onImage,
}: {
  blocks: Block[]
  activeSeg?: number
  activeWord?: number
  onImage: (image: UnitImage) => void
}) {
  return (
    <div className="reading text-ink">
      {blocks.map((block) => {
        switch (block.type) {
          case 'h2':
            return <h2 key={block.id}>{block.text}</h2>
          case 'h3':
            return <h3 key={block.id}>{block.text}</h3>
          case 'hr':
            return <hr key={block.id} className="my-6 border-line" />
          case 'p':
            return (
              <p
                key={block.id}
                className={block.seg === activeSeg && activeWord < 0 ? 'reading-para-active' : undefined}
              >
                <Inline parts={block.parts} seg={block.seg} activeSeg={activeSeg} activeWord={activeWord} />
              </p>
            )
          case 'quote':
            return (
              <blockquote
                key={block.id}
                className={block.seg === activeSeg && activeWord < 0 ? 'reading-para-active' : undefined}
              >
                <Inline parts={block.parts} seg={block.seg} activeSeg={activeSeg} activeWord={activeWord} />
              </blockquote>
            )
          case 'ul':
          case 'ol':
            return (
              <ul key={block.id} className={block.type === 'ol' ? 'list-decimal' : 'list-disc'}>
                {block.items.map((item, index) => (
                  <li
                    key={index}
                    className={item.seg === activeSeg && activeWord < 0 ? 'reading-para-active' : undefined}
                  >
                    <Inline parts={item.parts} seg={item.seg} activeSeg={activeSeg} activeWord={activeWord} />
                  </li>
                ))}
              </ul>
            )
          case 'img':
            return (
              <figure key={block.id} className="my-6 overflow-hidden rounded-2xl border border-line bg-surface">
                <button
                  type="button"
                  onClick={() => onImage({ src: block.src, alt: block.alt, caption: block.caption })}
                  className="group block w-full cursor-zoom-in"
                  aria-label={`View larger image: ${block.alt}`}
                >
                  <img
                    src={block.src}
                    alt={block.alt}
                    loading="lazy"
                    className="mx-auto w-full max-w-2xl transition-transform duration-300 group-hover:scale-[1.01]"
                  />
                </button>
                <figcaption className="border-t border-line px-4 py-2.5 text-xs text-muted">
                  {block.caption}
                  <span className="ml-2 hidden text-[10px] uppercase tracking-wider text-muted/70 sm:inline">Click to enlarge</span>
                </figcaption>
              </figure>
            )
          default:
            return null
        }
      })}
    </div>
  )
}
