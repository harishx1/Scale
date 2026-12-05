import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  Check,
  Clock3,
  Contrast,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Type,
  UserRound,
  Waves,
} from 'lucide-react'

import { Avatar, Badge, Button, Card, Modal } from '../../components/ui'
import { cx } from '../../lib/format'
import { READING_FONTS, PROFILES, PROFILE_ORDER, THEMES, defaultPrefs, profileInk } from '../../lib/profile'
import { changeProfile, persistPrefs } from '../../lib/prefs'
import type { Prefs, Profile } from '../../lib/types'
import { useAuth } from '../../state/auth'
import { useUi } from '../../state/ui'

const THEME_ICONS = {
  light: Sun,
  cream: Palette,
  dark: Moon,
  contrast: Contrast,
} as const

export function Settings() {
  const navigate = useNavigate()
  const user = useAuth((state) => state.user)
  const prefs = useAuth((state) => state.prefs)
  const logout = useAuth((state) => state.logout)
  const toast = useUi((state) => state.toast)

  const [profileModal, setProfileModal] = useState<Profile | null>(null)
  const [switching, setSwitching] = useState(false)

  if (!user) return null
  const profile = PROFILES[user.profile]

  const update = (patch: Partial<Prefs>) => persistPrefs(patch)

  async function applyProfile(next: Profile) {
    setSwitching(true)
    try {
      await changeProfile(next)
      toast(
        `Profile changed to ${PROFILES[next].label}. Your progress is unchanged — the workspace and dashboard now follow the new profile.`,
        'success',
      )
      setProfileModal(null)
    } catch {
      toast('Could not switch your profile. Please try again.', 'error')
    } finally {
      setSwitching(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl tracking-tight sm:text-3xl">Settings</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Your learning profile shapes the dashboard and workspace. Every accessibility control is yours to change at
          any time, and changes save immediately.
        </p>
      </div>

      {/* Profile */}
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <UserRound size={16} className="text-primary" /> Learning profile
            </h3>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
              A profile is a learning preference, not a diagnosis. Switching profiles never deletes your progress or
              material.
            </p>
          </div>
          <Badge tone="primary">Currently: {profile.label}</Badge>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {PROFILE_ORDER.map((key) => {
            const meta = PROFILES[key]
            const active = user.profile === key
            return (
              <div
                key={key}
                className={cx(
                  'rounded-2xl border p-4 transition-colors',
                  active ? 'border-primary bg-primary-soft/50' : 'border-line bg-surface',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: meta.color }} />
                    {meta.label}
                  </span>
                  {active ? (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-ink">
                      <Check size={11} />
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-[11px] font-medium" style={{ color: profileInk(key, prefs.theme) }}>{meta.tagline}</p>
                <p className="mt-2 text-xs leading-relaxed text-muted">{meta.description}</p>
                <Button
                  variant={active ? 'ghost' : 'secondary'}
                  size="sm"
                  className="mt-3 w-full"
                  disabled={active}
                  onClick={() => setProfileModal(key)}
                >
                  {active ? 'Active profile' : `Switch to ${meta.label}`}
                </Button>
              </div>
            )
          })}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Appearance */}
        <Card>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Palette size={16} className="text-primary" /> Appearance
          </h3>

          <div className="mt-4">
            <p className="label">Theme</p>
            <div className="grid grid-cols-2 gap-2">
              {THEMES.map((theme) => {
                const Icon = THEME_ICONS[theme.id]
                const active = prefs.theme === theme.id
                return (
                  <button
                    key={theme.id}
                    onClick={() => update({ theme: theme.id })}
                    aria-pressed={active}
                    className={cx(
                      'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors',
                      active ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:bg-surface-2',
                    )}
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-md border border-line" style={{ background: theme.swatch }}>
                      <Icon size={12} className={theme.id === 'dark' ? 'text-white' : 'text-black/70'} />
                    </span>
                    {theme.label}
                    {active ? <Check size={13} className="ml-auto" /> : null}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-4">
            <p className="label">Reading typeface</p>
            <div className="grid grid-cols-2 gap-2">
              {READING_FONTS.map((font) => (
                <button
                  key={font.id}
                  onClick={() => update({ fontFamily: font.id })}
                  className={cx(
                    'rounded-xl border px-3 py-2 text-left transition-colors',
                    prefs.fontFamily === font.id ? 'border-primary bg-primary-soft' : 'border-line hover:bg-surface-2',
                  )}
                >
                  <span
                    className="block text-sm text-ink"
                    style={{
                      fontFamily:
                        font.id === 'atkinson'
                          ? '"Atkinson Hyperlegible"'
                          : font.id === 'lexend'
                            ? 'Lexend'
                            : font.id === 'lora'
                              ? 'Lora'
                              : 'Inter',
                    }}
                  >
                    {font.label}
                  </span>
                  <span className="block text-[10px] text-muted">{font.note}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between">
              <p className="label mb-0">Reading text size</p>
              <span className="text-[11px] text-muted">{Math.round(prefs.fontSize * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.85}
              max={1.6}
              step={0.05}
              value={prefs.fontSize}
              onChange={(event) => update({ fontSize: Number(event.target.value) })}
              className="mt-2 w-full accent-[var(--primary)]"
              aria-label="Reading text size"
            />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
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
        </Card>

        {/* Accessibility */}
        <Card>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Waves size={16} className="text-primary" /> Accessibility and sensory
          </h3>
          <div className="mt-3 divide-y divide-line">
            <SettingsToggle
              icon={Type}
              label="Reading ruler"
              description="A horizontal guide follows your cursor across lesson text."
              checked={prefs.readingRuler}
              onChange={(value) => update({ readingRuler: value })}
            />
            <SettingsToggle
              icon={Monitor}
              label="Reduce motion"
              description="Turns off decorative animation, parallax and the 3D hero motion."
              checked={prefs.reduceMotion}
              onChange={(value) => update({ reduceMotion: value })}
            />
            <SettingsToggle
              icon={Sparkles}
              label="Low-stimulation visuals"
              description="Removes background decoration and calmer colour washes."
              checked={prefs.lowStimulation}
              onChange={(value) => update({ lowStimulation: value })}
            />
            <SettingsToggle
              icon={Bell}
              label="Interface sounds"
              description="Optional, subtle feedback sounds. Audio never plays without your action."
              checked={prefs.sounds}
              onChange={(value) => update({ sounds: value })}
            />
            <SettingsToggle
              icon={Bell}
              label="In-app notifications"
              description="Show reminders and progress messages inside Scale."
              checked={prefs.notifications}
              onChange={(value) => update({ notifications: value })}
            />
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2.5">
            <ShieldCheck size={15} className="shrink-0 text-primary" />
            <p className="text-[11px] leading-relaxed text-muted">
              Reduced motion is also respected automatically from your operating system preference.
            </p>
          </div>
        </Card>

        {/* Focus */}
        <Card>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Clock3 size={16} className="text-primary" /> Focus sessions
          </h3>
          <p className="mt-1 text-[11px] text-muted">Default durations. You can still choose a different length each time.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="focus-duration" className="label">Default focus length</label>
              <select
                id="focus-duration"
                className="field"
                value={prefs.focusDuration}
                onChange={(event) => update({ focusDuration: Number(event.target.value) })}
              >
                {[10, 15, 20, 25, 30, 45].map((value) => (
                  <option key={value} value={value}>{value} minutes</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="break-duration" className="label">Break length</label>
              <select
                id="break-duration"
                className="field"
                value={prefs.breakDuration}
                onChange={(event) => update({ breakDuration: Number(event.target.value) })}
              >
                {[3, 5, 10, 15].map((value) => (
                  <option key={value} value={value}>{value} minutes</option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-3 divide-y divide-line">
            <SettingsToggle
              label="Suggest breaks"
              description="Offers an optional break when a focus timer completes. Breaks are never forced."
              checked={prefs.breaksEnabled}
              onChange={(value) => update({ breaksEnabled: value })}
            />
            <SettingsToggle
              label="Show focus hints"
              description="Displays short prompts about pausing, restarting or ending a session."
              checked={prefs.showFocusHints}
              onChange={(value) => update({ showFocusHints: value })}
            />
          </div>
        </Card>

        {/* Account */}
        <Card className="flex flex-col">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <KeyRound size={16} className="text-primary" /> Account
          </h3>
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-3 py-3">
            <Avatar name={user.username} color={profile.color} size={42} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{user.username}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
          </div>
          <dl className="mt-4 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Profile</dt>
              <dd className="font-medium text-ink">{profile.label} · {profile.short}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Data ownership</dt>
              <dd className="font-medium text-ink">This account only</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">AI processing</dt>
              <dd className="font-medium text-ink">Server-side, key never exposed</dd>
            </div>
          </dl>

          <div className="mt-auto space-y-2 pt-5">
            <Button
              variant="secondary"
              className="w-full"
              icon={RotateCcw}
              onClick={() => {
                persistPrefs(defaultPrefs(user.profile))
                toast('Accessibility settings were reset to the defaults for your profile.', 'success')
              }}
            >
              Reset all preferences
            </Button>
            <Button
              variant="danger"
              className="w-full"
              icon={LogOut}
              onClick={() => {
                logout()
                navigate('/')
              }}
            >
              Log out
            </Button>
          </div>
        </Card>
      </div>

      <p className="px-1 text-[11px] leading-relaxed text-muted">
        Scale is a learning support tool. It does not diagnose, treat or replace professional advice. If you are
        struggling, consider speaking with a qualified professional.
      </p>

      <Modal
        open={profileModal !== null}
        onClose={() => setProfileModal(null)}
        title="Switch learning profile?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setProfileModal(null)}>Cancel</Button>
            <Button loading={switching} onClick={() => profileModal && applyProfile(profileModal)}>
              Switch profile
            </Button>
          </>
        }
      >
        {profileModal ? (
          <div className="space-y-3 text-sm text-muted">
            <p>
              Your dashboard priorities and workspace layout will follow the{' '}
              <span className="font-semibold text-ink">{PROFILES[profileModal].label}</span> profile. Your accessibility
              preferences stay exactly as you set them.
            </p>
            <ul className="space-y-1.5 text-xs">
              {PROFILES[profileModal].workspacePriority.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check size={12} className="text-primary" /> {item}
                </li>
              ))}
            </ul>
            <p className="rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-xs">
              Your documents, completed units, quiz attempts and focus history stay exactly where they are.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

function SettingsToggle({
  icon: Icon,
  label,
  description,
  checked,
  onChange,
}: {
  icon?: typeof Bell
  label: string
  description: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-xs font-medium text-ink">
          {Icon ? <Icon size={13} className="text-muted" /> : null}
          {label}
        </p>
        <p className="mt-0.5 text-[11px] leading-snug text-muted">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors',
          checked ? 'border-primary bg-primary' : 'border-line bg-surface-2',
        )}
      >
        <span className={cx('absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-[3px]')} />
      </button>
    </div>
  )
}
