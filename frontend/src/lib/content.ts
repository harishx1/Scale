export interface InlinePart {
  text: string
  bold?: boolean
  italic?: boolean
}

export interface MediaItem {
  src: string
  alt: string
  caption: string
}

export type Block =
  | { type: 'h2' | 'h3'; id: string; text: string }
  | { type: 'p' | 'quote'; id: string; parts: InlinePart[]; plain: string; seg: number }
  | { type: 'ul' | 'ol'; id: string; items: { parts: InlinePart[]; plain: string; seg: number }[] }
  | { type: 'img'; id: string; src: string; alt: string; caption: string }
  | { type: 'hr'; id: string }

export interface ParsedContent {
  blocks: Block[]
  segments: string[]
}

function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = []
  const regex = /(\*\*([^*]+)\*\*|\*([^*]+)\*)/g
  let last = 0
  let match: RegExpExecArray | null
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index) })
    if (match[2]) parts.push({ text: match[2], bold: true })
    else if (match[3]) parts.push({ text: match[3], italic: true })
    last = regex.lastIndex
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts.filter((part) => part.text.length > 0)
}

const plainOf = (parts: InlinePart[]) => parts.map((part) => part.text).join('')

const IMAGE_RE = /^!\[([^\]]*)\]\(([^)]+)\)$/

/**
 * A small, tolerant Markdown reader for lesson content.
 * It handles headings, paragraphs, lists, quotes, images and rules, including
 * content where a heading is immediately followed by text without a blank line.
 */
export function parseContent(markdown: string): ParsedContent {
  const blocks: Block[] = []
  const segments: string[] = []

  const nextSeg = (plain: string) => {
    segments.push(plain)
    return segments.length - 1
  }

  const pushParagraph = (lines: string[], blockId: string) => {
    if (!lines.length) return
    const parts = parseInline(lines.join(' ').trim())
    const plain = plainOf(parts)
    if (!plain) return
    blocks.push({ type: 'p', id: blockId, parts, plain, seg: nextSeg(plain) })
  }

  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  let paragraph: string[] = []
  let blockIndex = 0
  let listBuffer: { type: 'ul' | 'ol'; lines: string[] } | null = null

  const flushParagraph = () => {
    if (!paragraph.length) return
    pushParagraph(paragraph, `b${blockIndex++}`)
    paragraph = []
  }

  const flushList = () => {
    if (!listBuffer) return
    const items = listBuffer.lines.map((line) => {
      const parts = parseInline(line)
      const plain = plainOf(parts)
      return { parts, plain, seg: nextSeg(plain) }
    })
    blocks.push({ type: listBuffer.type, id: `b${blockIndex++}`, items })
    listBuffer = null
  }

  const flushAll = () => {
    flushParagraph()
    flushList()
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()

    if (!line) {
      flushAll()
      continue
    }

    if (line === '---' || line === '***') {
      flushAll()
      blocks.push({ type: 'hr', id: `b${blockIndex++}` })
      continue
    }

    const imageMatch = line.match(IMAGE_RE)
    if (imageMatch) {
      flushAll()
      const [altPart, captionPart] = imageMatch[1].split('|')
      blocks.push({
        type: 'img',
        id: `b${blockIndex++}`,
        src: imageMatch[2],
        alt: (altPart || '').trim(),
        caption: (captionPart || altPart || '').trim(),
      })
      continue
    }

    if (line.startsWith('### ')) {
      flushAll()
      blocks.push({ type: 'h3', id: `b${blockIndex++}`, text: line.slice(4).trim() })
      continue
    }

    if (line.startsWith('## ')) {
      flushAll()
      blocks.push({ type: 'h2', id: `b${blockIndex++}`, text: line.slice(3).trim() })
      continue
    }

    if (line.startsWith('# ')) {
      flushAll()
      blocks.push({ type: 'h2', id: `b${blockIndex++}`, text: line.slice(2).trim() })
      continue
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      flushParagraph()
      if (listBuffer && listBuffer.type !== 'ul') flushList()
      if (!listBuffer) listBuffer = { type: 'ul', lines: [] }
      listBuffer.lines.push(line.slice(2).trim())
      continue
    }

    const ordered = line.match(/^\d+[.)]\s+(.*)$/)
    if (ordered) {
      flushParagraph()
      if (listBuffer && listBuffer.type !== 'ol') flushList()
      if (!listBuffer) listBuffer = { type: 'ol', lines: [] }
      listBuffer.lines.push(ordered[1].trim())
      continue
    }

    if (line.startsWith('>')) {
      flushAll()
      const quoteLines: string[] = []
      // Quotes are normally a single line; merge any directly following quote lines.
      quoteLines.push(line.replace(/^>\s?/, '').trim())
      const parts = parseInline(quoteLines.join(' '))
      const plain = plainOf(parts)
      blocks.push({ type: 'quote', id: `b${blockIndex++}`, parts, plain, seg: nextSeg(plain) })
      continue
    }

    if (listBuffer) flushList()
    paragraph.push(line)
  }

  flushAll()
  return { blocks, segments }
}

export function wordIndexAt(plain: string, charIndex: number): number {
  if (!plain) return -1
  const upTo = plain.slice(0, Math.max(0, charIndex))
  const words = upTo.trim().split(/\s+/).filter(Boolean)
  const endsWithSpace = /\s$/.test(upTo)
  const index = words.length - 1
  if (index < 0) return 0
  return endsWithSpace && charIndex > 0 ? index + 1 : index
}

export function firstMedia(images: MediaItem[]): MediaItem | null {
  return images.length ? images[0] : null
}
