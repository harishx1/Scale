import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileText,
  FolderOpen,
  UploadCloud,
} from 'lucide-react'

import { Badge, Button, Card, EmptyState, ProgressBar, Spinner } from '../../components/ui'
import { api, ApiError } from '../../lib/api'
import { cx, relativeTime } from '../../lib/format'
import type { DocumentSummary, UnitSummary } from '../../lib/types'
import { useUi } from '../../state/ui'

const ACCEPTED = '.pdf,.docx,.doc,.txt,.md,.markdown'

export function Library() {
  const [documents, setDocuments] = useState<DocumentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<number | null>(null)
  const [details, setDetails] = useState<Record<number, UnitSummary[]>>({})
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [opening, setOpening] = useState<number | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const toast = useUi((state) => state.toast)

  const load = useCallback(async () => {
    const list = await api.get<DocumentSummary[]>('/documents')
    setDocuments(list)
  }, [])

  useEffect(() => {
    load()
      .catch(() => toast('Could not load your materials. Check that the Scale server is running.', 'error'))
      .finally(() => setLoading(false))
  }, [load, toast])

  async function toggleDoc(id: number) {
    if (expanded === id) {
      setExpanded(null)
      return
    }
    setExpanded(id)
    if (!details[id]) {
      try {
        const data = await api.get<{ units: UnitSummary[] }>(`/documents/${id}`)
        setDetails((current) => ({ ...current, [id]: data.units }))
      } catch {
        toast('Could not load the units for this material.', 'error')
      }
    }
  }

  async function openDocument(doc: DocumentSummary) {
    setOpening(doc.id)
    try {
      let units = details[doc.id]
      if (!units) {
        const data = await api.get<{ units: UnitSummary[] }>(`/documents/${doc.id}`)
        units = data.units
        setDetails((current) => ({ ...current, [doc.id]: units }))
      }
      const next = units.find((unit) => !unit.completed) ?? units[0]
      if (next) navigate(`/app/workspace/${next.id}`)
    } catch {
      toast('Could not open this material.', 'error')
    } finally {
      setOpening(null)
    }
  }

  async function upload(file: File) {
    const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
    const allowed = ['.pdf', '.docx', '.doc', '.txt', '.md', '.markdown', '.text']
    if (!allowed.includes(extension)) {
      toast('Please upload a PDF, DOCX, TXT or Markdown file.', 'error')
      return
    }
    if (file.size > 25 * 1024 * 1024) {
      toast('This file is too large. The maximum size is 25 MB.', 'error')
      return
    }
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const result = await api.upload<{ document: DocumentSummary; units: UnitSummary[] }>('/documents/upload', form)
      setDetails((current) => ({ ...current, [result.document.id]: result.units }))
      await load()
      setExpanded(result.document.id)
      toast(`Organised into ${result.units.length} learning units. Review the structure below.`, 'success')
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Upload failed. Please try again.', 'error')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl tracking-tight sm:text-3xl">My learning</h2>
          <p className="mt-1 text-sm text-muted">Your uploaded materials, organised into focused learning units.</p>
        </div>
        <Button icon={UploadCloud} onClick={() => fileRef.current?.click()} disabled={uploading}>
          Upload material
        </Button>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          const file = event.dataTransfer.files?.[0]
          if (file) void upload(file)
        }}
        className={cx(
          'relative rounded-2xl border-2 border-dashed p-6 text-center transition-colors',
          dragging ? 'border-primary bg-primary-soft' : 'border-line bg-surface',
        )}
      >
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPTED}
          aria-label="Upload a learning document"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void upload(file)
          }}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-2 py-3">
            <Spinner />
            <p className="text-sm font-medium">Extracting and organising your content…</p>
            <p className="text-xs text-muted">This can take a few seconds. The original document stays unchanged.</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <UploadCloud size={21} />
            </span>
            <p className="text-sm font-medium">Drag and drop a document, or browse</p>
            <p className="text-xs text-muted">PDF, DOCX, TXT or Markdown · up to 25 MB · scanned PDFs without text are flagged</p>
            <Button variant="secondary" size="sm" className="mt-1" onClick={() => fileRef.current?.click()}>
              Choose a file
            </Button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1].map((index) => <div key={index} className="h-24 rounded-2xl shimmer" />)}
        </div>
      ) : documents.length === 0 ? (
        <Card>
          <EmptyState
            icon={FolderOpen}
            title="No materials yet"
            description="Upload a chapter to turn it into short learning units, or start with the built-in Human Digestive System sample once your account has content."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => {
            const percent = doc.unit_count ? (doc.completed_count / doc.unit_count) * 100 : 0
            const isOpen = expanded === doc.id
            const units = details[doc.id]
            return (
              <Card key={doc.id} className="p-0">
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-2">
                    {doc.cover ? (
                      <img src={doc.cover} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted"><FileText size={22} /></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-ink">{doc.title}</h3>
                      {doc.status !== 'ready' ? <Badge tone="accent">{doc.status}</Badge> : null}
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {doc.unit_count} learning units · {doc.page_count || 1} page{doc.page_count === 1 ? '' : 's'} · added {relativeTime(doc.created_at)}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <ProgressBar value={percent} className="max-w-xs" />
                      <span className="text-[11px] text-muted">{doc.completed_count}/{doc.unit_count}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => toggleDoc(doc.id)}
                      aria-expanded={isOpen}
                    >
                      Units <ChevronDown size={14} className={cx('transition-transform', isOpen && 'rotate-180')} />
                    </Button>
                    <Button size="sm" loading={opening === doc.id} onClick={() => openDocument(doc)}>
                      {doc.completed_count > 0 ? 'Continue' : 'Start'} <ChevronRight size={14} />
                    </Button>
                  </div>
                </div>

                {isOpen ? (
                  <div className="border-t border-line px-4 py-3">
                    {!units ? (
                      <div className="flex items-center gap-2 py-3 text-sm text-muted"><Spinner className="h-4 w-4" /> Loading units…</div>
                    ) : (
                      <ol className="space-y-1">
                        {units.map((unit, index) => (
                          <li key={unit.id}>
                            <Link
                              to={`/app/workspace/${unit.id}`}
                              className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-surface-2"
                            >
                              <span className={cx(
                                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold',
                                unit.completed ? 'border-primary bg-primary text-primary-ink' : 'border-line text-muted',
                              )}>
                                {unit.completed ? <CheckCircle2 size={12} /> : index + 1}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm text-ink">{unit.title}</span>
                                <span className="block text-[11px] text-muted">{unit.est_minutes} min · {unit.source_ref}</span>
                              </span>
                              <span className="text-[11px] font-medium text-primary">
                                {unit.completed ? 'Review' : unit.position > 0 ? 'Continue' : 'Start'}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                ) : null}
              </Card>
            )
          })}
        </div>
      )}

      <div className="flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-xs text-muted">
        <BookOpen size={15} className="text-primary" />
        The same source document stays unchanged. Scale only organises and presents it for your learning profile.
      </div>
    </div>
  )
}
