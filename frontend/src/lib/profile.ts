import type { Prefs, Profile } from './types'

export interface ProfileMeta {
  label: string
  short: string
  tagline: string
  description: string
  color: string
  soft: string
  widgets: string[]
  workspacePriority: string[]
}

export const PROFILES: Record<Profile, ProfileMeta> = {
  adhd: {
    label: 'ADHD',
    short: 'Focus-first',
    tagline: 'Short, active lessons that keep momentum.',
    description:
      'A distraction-free workspace, small content sections and a focus timer that helps you start and keep going.',
    color: '#9E4C20',
    soft: '#F7E8DC',
    widgets: ['continue', 'tasks', 'focus', 'progress', 'recent', 'quick'],
    workspacePriority: ['Distraction-free mode', 'Small content sections', 'Focus session', 'Visible progress'],
  },
  dyslexia: {
    label: 'Dyslexia',
    short: 'Reading-first',
    tagline: 'Read, listen and adjust the page to suit you.',
    description:
      'Synchronised read-aloud, adjustable typography, a reading ruler and simpler explanations of difficult text.',
    color: '#35608F',
    soft: '#E7EEF8',
    widgets: ['continue', 'recent', 'audio', 'reading', 'revision', 'progress'],
    workspacePriority: ['Read aloud', 'Reading customisation', 'Simplified explanations', 'Image-supported content'],
  },
  autism: {
    label: 'Autism',
    short: 'Structure-first',
    tagline: 'Predictable lessons with no surprises.',
    description:
      'A clear lesson roadmap, explicit step-by-step instructions and full control over motion, sound and sensory comfort.',
    color: '#446B45',
    soft: '#E8F0E6',
    widgets: ['schedule', 'upcoming', 'continue', 'progress', 'recent', 'sensory'],
    workspacePriority: ['Lesson roadmap', 'Explicit instructions', 'Consistent structure', 'Sensory settings'],
  },
}

export const PROFILE_ORDER: Profile[] = ['adhd', 'dyslexia', 'autism']

const DARK_PROFILE_INK: Record<Profile, string> = {
  adhd: '#F0B27A',
  dyslexia: '#A9C7EE',
  autism: '#B4D6B5',
}

/** Readable profile text colour for the active theme. Backgrounds use `PROFILES[p].color`. */
export function profileInk(profile: Profile, theme: string): string {
  return theme === 'dark' ? DARK_PROFILE_INK[profile] : PROFILES[profile].color
}

export const THEMES = [
  { id: 'light', label: 'Light', swatch: '#F6F3EC' },
  { id: 'cream', label: 'Warm', swatch: '#F2E7D3' },
  { id: 'dark', label: 'Dark', swatch: '#171B19' },
  { id: 'contrast', label: 'High contrast', swatch: '#FFFFFF' },
] as const

export const READING_FONTS = [
  { id: 'inter', label: 'Inter', note: 'Clean and familiar' },
  { id: 'atkinson', label: 'Atkinson Hyperlegible', note: 'Designed for legibility' },
  { id: 'lexend', label: 'Lexend', note: 'Open, spacious letterforms' },
  { id: 'lora', label: 'Lora', note: 'A calm serif' },
] as const

export function defaultPrefs(profile: Profile): Prefs {
  return {
    theme: profile === 'autism' ? 'cream' : 'light',
    fontSize: profile === 'dyslexia' ? 1.05 : 1,
    fontFamily: profile === 'dyslexia' ? 'atkinson' : 'inter',
    lineSpacing: profile === 'dyslexia' ? 1.85 : 1.65,
    paragraphSpacing: 1,
    readingRuler: profile === 'dyslexia',
    reduceMotion: profile === 'autism',
    sounds: profile !== 'autism',
    notifications: true,
    lowStimulation: profile === 'autism',
    audioSpeed: 1,
    focusDuration: profile === 'adhd' ? 15 : 20,
    breakDuration: 5,
    breaksEnabled: true,
    showFocusHints: true,
  }
}
