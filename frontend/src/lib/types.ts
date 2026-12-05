export type Profile = 'adhd' | 'dyslexia' | 'autism'

export interface Prefs {
  theme: 'light' | 'dark' | 'cream' | 'contrast'
  fontSize: number
  fontFamily: 'inter' | 'atkinson' | 'lexend' | 'lora'
  lineSpacing: number
  paragraphSpacing: number
  readingRuler: boolean
  reduceMotion: boolean
  sounds: boolean
  notifications: boolean
  lowStimulation: boolean
  audioSpeed: number
  focusDuration: number
  breakDuration: number
  breaksEnabled: boolean
  showFocusHints: boolean
}

export interface User {
  id: number
  username: string
  email: string
  profile: Profile
  created_at: string
  prefs: Prefs
}

export interface UnitSummary {
  id: number
  title: string
  intro: string
  est_minutes: number
  source_ref: string
  order_index: number
  key_concepts: string[]
  image_count: number
  completed: boolean
  position: number
}

export interface UnitImage {
  src: string
  alt: string
  caption: string
  credit?: string
  license?: string
  source?: string
}

export interface UnitCheck {
  prompt: string
  options: string[]
  answer: string
  explanation: string
  concept: string
}

export interface UnitDetail extends UnitSummary {
  content: string
  images: UnitImage[]
  check: UnitCheck | null
  document_id: number
  chapter_title: string
  document_title: string
  document_unit_count: number
  document_completed_count: number
  unit_index: number
  previous: { id: number; title: string } | null
  next: { id: number; title: string } | null
  last_viewed_at: string
}

export interface DocumentSummary {
  id: number
  title: string
  filename: string
  status: string
  page_count: number
  created_at: string
  unit_count: number
  completed_count: number
  cover: string | null
  last_studied: string | null
}

export interface ResumeInfo {
  document_id: number
  document_title: string
  unit_id: number
  unit_title: string
  completed: boolean
  completed_count: number
  unit_count: number
  position: number
  concepts: string[]
  last_completed_title: string | null
  next_unit_id: number | null
  next_unit_title: string | null
  last_viewed_at: string
  next_action: string
}

export interface ActivityItem {
  id: number
  type: string
  description: string
  created_at: string
}

export interface Stats {
  units_completed: number
  units_total: number
  sessions: number
  study_minutes: number
  avg_accuracy: number | null
  quiz_attempts: number
  revision: string[]
  documents: DocumentSummary[]
  activity: ActivityItem[]
}

export interface UpNextItem {
  unit_id: number
  unit_title: string
  document_id: number
  document_title: string
  est_minutes: number
}

export interface FocusSession {
  id: number
  unit_id: number | null
  document_id: number | null
  goal: string
  duration_sec: number
  elapsed_sec: number
  remaining_sec: number
  status: 'running' | 'paused' | 'completed' | 'ended'
  started_at: string
  last_resumed_at: string | null
  ended_at: string | null
}

export interface QuizQuestion {
  id: number
  type: 'mcq' | 'tf' | 'fill'
  prompt: string
  options: string[]
  concept: string
}

export interface QuizRun {
  quiz: { id: number; difficulty: string; unit_id: number; unit_title: string }
  questions: QuizQuestion[]
}

export interface QuestionFeedback {
  correct: boolean
  correct_answer: string
  explanation: string
  concept: string
}

export interface QuizResultEntry {
  question_id: number
  prompt: string
  correct: boolean
  your_answer: string
  correct_answer: string
  explanation: string
  concept: string
}

export interface QuizResult {
  attempt_id: number
  unit_id: number
  unit_title: string
  score: number
  total: number
  accuracy: number
  results: QuizResultEntry[]
  revision: string[]
  created_at: string
}

export interface AttemptSummary {
  id: number
  unit_id: number
  unit_title: string
  score: number
  total: number
  accuracy: number
  created_at: string
}
