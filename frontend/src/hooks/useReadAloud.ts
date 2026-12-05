import { useCallback, useEffect, useRef, useState } from 'react'

import { api } from '../lib/api'
import { wordIndexAt } from '../lib/content'

export type ReadAloudStatus = 'idle' | 'loading' | 'playing' | 'paused'
export type ReadAloudEngine = 'natural' | 'browser'

export interface ReadAloudApi {
  supported: boolean
  status: ReadAloudStatus
  engine: ReadAloudEngine | null
  segmentIndex: number
  wordIndex: number
  rate: number
  play: () => void
  pause: () => void
  resume: () => void
  stop: () => void
  replay: () => void
  previous: () => void
  next: () => void
  setRate: (rate: number) => void
  segmentCount: number
}

/**
 * Read aloud with two engines:
 * - "natural": server-side Sarvam voice, paragraph-level highlighting.
 * - "browser": Web Speech API, word-level highlighting where supported.
 * Natural voice is attempted first; any failure falls back to the browser.
 */
export function useReadAloud(segments: string[], preferNatural = true): ReadAloudApi {
  const supported =
    typeof window !== 'undefined' &&
    ('speechSynthesis' in window || typeof Audio !== 'undefined')
  const browserSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window

  const [status, setStatus] = useState<ReadAloudStatus>('idle')
  const [engine, setEngine] = useState<ReadAloudEngine | null>(null)
  const [segmentIndex, setSegmentIndex] = useState(-1)
  const [wordIndex, setWordIndex] = useState(-1)
  const [rate, setRateState] = useState(1)

  const seq = useRef(0)
  const rateRef = useRef(1)
  const segmentRef = useRef(-1)
  const voicesRef = useRef<SpeechSynthesisVoice[]>([])
  const segmentsRef = useRef(segments)
  const speakRef = useRef<(index: number) => void>(() => {})
  const preferNaturalRef = useRef(preferNatural)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const objectUrlRef = useRef<string | null>(null)
  const fetchRef = useRef<AbortController | null>(null)

  useEffect(() => {
    segmentsRef.current = segments
  }, [segments])

  useEffect(() => {
    if (!browserSupported) return
    const load = () => {
      voicesRef.current = window.speechSynthesis.getVoices()
    }
    load()
    window.speechSynthesis.addEventListener?.('voiceschanged', load)
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', load)
  }, [browserSupported])

  const releaseAudio = useCallback(() => {
    fetchRef.current?.abort()
    fetchRef.current = null
    const audio = audioRef.current
    if (audio) {
      audio.onended = null
      audio.onerror = null
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      audioRef.current = null
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
  }, [])

  const reset = useCallback(() => {
    segmentRef.current = -1
    setStatus('idle')
    setSegmentIndex(-1)
    setWordIndex(-1)
    setEngine(null)
  }, [])

  const stop = useCallback(() => {
    seq.current += 1
    releaseAudio()
    if (browserSupported) window.speechSynthesis.cancel()
    reset()
  }, [browserSupported, releaseAudio, reset])

  const speakBrowser = useCallback(
    (index: number) => {
      if (!browserSupported) {
        reset()
        return
      }
      const list = segmentsRef.current
      if (index < 0 || index >= list.length) {
        stop()
        return
      }
      const generation = ++seq.current
      releaseAudio()
      const synth = window.speechSynthesis
      synth.cancel()

      const utterance = new SpeechSynthesisUtterance(list[index])
      utterance.rate = rateRef.current
      utterance.lang = 'en-GB'
      const voice = voicesRef.current.find((item) => item.lang.startsWith('en'))
      if (voice) utterance.voice = voice

      utterance.onboundary = (event) => {
        if (generation !== seq.current) return
        if (event.name === 'word' || event.name === undefined) {
          setWordIndex(wordIndexAt(list[index], event.charIndex))
        }
      }
      utterance.onend = () => {
        if (generation !== seq.current) return
        if (index + 1 < list.length) {
          speakRef.current(index + 1)
        } else {
          reset()
        }
      }
      utterance.onerror = (event) => {
        if (generation !== seq.current) return
        if (event.error === 'interrupted' || event.error === 'canceled') return
        reset()
      }

      segmentRef.current = index
      setSegmentIndex(index)
      setWordIndex(-1)
      setEngine('browser')
      setStatus('playing')
      synth.speak(utterance)
    },
    [browserSupported, releaseAudio, reset, stop],
  )

  const speakNatural = useCallback(
    async (index: number) => {
      const list = segmentsRef.current
      if (index < 0 || index >= list.length) {
        stop()
        return
      }
      const generation = ++seq.current
      releaseAudio()
      if (browserSupported) window.speechSynthesis.cancel()

      segmentRef.current = index
      setSegmentIndex(index)
      setWordIndex(-1)
      setEngine('natural')
      setStatus('loading')

      const controller = new AbortController()
      fetchRef.current = controller
      try {
        const blob = await api.postBlob('/tts', { text: list[index], pace: 1 }, controller.signal)
        if (generation !== seq.current) return
        const url = URL.createObjectURL(blob)
        objectUrlRef.current = url
        const audio = new Audio(url)
        audioRef.current = audio
        audio.playbackRate = rateRef.current
        audio.preservesPitch = true
        audio.onended = () => {
          if (generation !== seq.current) return
          if (index + 1 < list.length) {
            speakRef.current(index + 1)
          } else {
            releaseAudio()
            reset()
          }
        }
        audio.onerror = () => {
          if (generation !== seq.current) return
          speakBrowser(index)
        }
        await audio.play()
        if (generation !== seq.current) return
        setStatus('playing')
      } catch {
        if (generation !== seq.current) return
        // Natural voice unavailable: keep the lesson readable with the browser voice.
        speakBrowser(index)
      }
    },
    [browserSupported, releaseAudio, reset, speakBrowser, stop],
  )

  const speak = useCallback(
    (index: number) => {
      if (preferNaturalRef.current) {
        void speakNatural(index)
      } else {
        speakBrowser(index)
      }
    },
    [speakBrowser, speakNatural],
  )

  useEffect(() => {
    speakRef.current = speak
  }, [speak])

  useEffect(() => {
    preferNaturalRef.current = preferNatural
    stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferNatural])

  // Stop playback when the lesson content changes or the component unmounts.
  useEffect(() => {
    stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segments])

  useEffect(() => () => {
    seq.current += 1
    fetchRef.current?.abort()
    audioRef.current?.pause()
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }, [])

  return {
    supported,
    status,
    engine,
    segmentIndex,
    wordIndex,
    rate,
    segmentCount: segments.length,
    play: () => {
      if (status === 'loading') return
      if (status === 'paused') {
        if (engine === 'natural' && audioRef.current) {
          void audioRef.current.play()
        } else if (browserSupported) {
          window.speechSynthesis.resume()
        }
        setStatus('playing')
        return
      }
      speak(segmentRef.current >= 0 ? segmentRef.current : 0)
    },
    pause: () => {
      if (status !== 'playing') return
      if (engine === 'natural' && audioRef.current) {
        audioRef.current.pause()
      } else if (browserSupported) {
        window.speechSynthesis.pause()
      }
      setStatus('paused')
    },
    resume: () => {
      if (status !== 'paused') return
      if (engine === 'natural' && audioRef.current) {
        void audioRef.current.play()
      } else if (browserSupported) {
        window.speechSynthesis.resume()
      }
      setStatus('playing')
    },
    stop,
    replay: () => speak(segmentRef.current >= 0 ? segmentRef.current : 0),
    previous: () => speak(Math.max(0, (segmentRef.current < 0 ? 0 : segmentRef.current) - 1)),
    next: () =>
      speak(
        Math.min(
          segmentsRef.current.length - 1,
          (segmentRef.current < 0 ? -1 : segmentRef.current) + 1,
        ),
      ),
    setRate: (value: number) => {
      rateRef.current = value
      setRateState(value)
      if (engine === 'natural' && audioRef.current) {
        audioRef.current.playbackRate = value
      } else if (engine === 'browser' && status === 'playing' && segmentRef.current >= 0) {
        speakBrowser(segmentRef.current)
      }
    },
  }
}
