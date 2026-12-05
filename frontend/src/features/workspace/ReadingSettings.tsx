import { RotateCcw, Type } from 'lucide-react'

import { Button } from '../../components/ui'
import { cx } from '../../lib/format'
import { defaultPrefs, READING_FONTS, THEMES } from '../../lib/profile'
import { persistPrefs } from '../../lib/prefs'
import type { Prefs } from '../../lib/types'
import { useAuth } from '../../state/auth'

const SIZES = [
  { label: 'S', value: 0.92 },
  { label: 'M', value: 1.04 },
  { label: 'L', value: 1.2 },
  { label: 'XL', value: 1.4 },
]

export function ReadingSettings({ onClose }: { onClose?: () => void }) {
  const prefs = useAuth((state) => state.prefs)
  const profile = useAuth((state) => state.user?.profile ?? 'adhd')

  const update = (patch: Partial<Prefs>) => persistPrefs(patch)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><Type size={16} className="text-primary" /> Reading environment</h3>
        <button
          onClick={() => persistPrefs(defaultPrefs(profile))}
          className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink"
        >
          <RotateCcw size={13} /> Reset
        </button>
      </div>

      <div>
        <p className="label">Text size</p>
        <div className="grid grid-cols-4 gap-1.5">
          {SIZES.map((size) => (
            <button
              key={size.label}
              onClick={() => update({ fontSize: size.value })}
              className={cx(
                'rounded-lg border px-2 py-2 text-sm font-medium transition-colors',
                Math.abs(prefs.fontSize - size.value) < 0.02 ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:bg-surface-2',
              )}
            >
              {size.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="label">Typeface</p>
        <div className="grid grid-cols-2 gap-1.5">
          {READING_FONTS.map((font) => (
            <button
              key={font.id}
              onClick={() => update({ fontFamily: font.id })}
              className={cx(
                'rounded-lg border px-2.5 py-2 text-left transition-colors',
                prefs.fontFamily === font.id ? 'border-primary bg-primary-soft' : 'border-line hover:bg-surface-2',
              )}
            >
              <span className="block text-sm font-medium text-ink" style={{ fontFamily: font.id === 'atkinson' ? '"Atkinson Hyperlegible"' : font.id === 'lexend' ? 'Lexend' : font.id === 'lora' ? 'Lora' : 'Inter' }}>
                {font.label}
              </span>
              <span className="block text-[10px] text-muted">{font.note}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between">
            <p className="label mb-0">Line spacing</p>
            <span className="text-[11px] text-muted">{prefs.lineSpacing.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={1.3}
            max={2.2}
            step={0.05}
            value={prefs.lineSpacing}
            onChange={(event) => update({ lineSpacing: Number(event.target.value) })}
            className="mt-2 w-full accent-[var(--primary)]"
            aria-label="Line spacing"
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <p className="label mb-0">Paragraph spacing</p>
            <span className="text-[11px] text-muted">{prefs.paragraphSpacing.toFixed(1)}×</span>
          </div>
          <input
            type="range"
            min={0.6}
            max={1.8}
            step={0.1}
            value={prefs.paragraphSpacing}
            onChange={(event) => update({ paragraphSpacing: Number(event.target.value) })}
            className="mt-2 w-full accent-[var(--primary)]"
            aria-label="Paragraph spacing"
          />
        </div>
      </div>

      <div>
        <p className="label">Page theme</p>
        <div className="flex gap-2">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              onClick={() => update({ theme: theme.id })}
              className={cx(
                'flex flex-1 flex-col items-center gap-1 rounded-lg border px-2 py-2 text-[10px] font-medium',
                prefs.theme === theme.id ? 'border-primary text-primary' : 'border-line text-muted',
              )}
            >
              <span className="h-5 w-full rounded border border-line" style={{ background: theme.swatch }} />
              {theme.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-line bg-surface px-3 py-2.5">
        <ToggleRow
          label="Reading ruler"
          description="A horizontal guide that follows your cursor"
          checked={prefs.readingRuler}
          onChange={(value) => update({ readingRuler: value })}
        />
        <ToggleRow
          label="Reduce motion"
          description="Disable decorative animation everywhere"
          checked={prefs.reduceMotion}
          onChange={(value) => update({ reduceMotion: value })}
        />
      </div>

      {onClose ? <Button variant="secondary" className="w-full" onClick={onClose}>Done</Button> : null}
    </div>
  )
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-ink">{label}</p>
        <p className="text-[10px] text-muted">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cx('relative h-6 w-11 shrink-0 rounded-full border transition-colors', checked ? 'border-primary bg-primary' : 'border-line bg-surface-2')}
      >
        <span className={cx('absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-[3px]')} />
      </button>
    </div>
  )
}
