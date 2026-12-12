import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  MAX_KNOWN_TOPICS,
  PROFILE_KEY,
  parseProfile,
  readJson,
  writeJson,
  type Contrast,
  type Persona,
  type Profile,
  type Representation,
  type TextScale,
} from './persist'

export type ProfileApi = Profile & {
  setKnownTopics: (topics: readonly string[]) => void
  setTextScale: (value: TextScale) => void
  setContrast: (value: Contrast) => void
  setRepresentation: (value: Representation) => void
  setPersona: (persona: Persona | null) => void
  setGoalCompleted: (persona: Persona, completed: boolean) => void
  resetGoals: () => void
}

const ProfileContext = createContext<ProfileApi | null>(null)

export function cleanKnownTopics(topics: readonly string[]): string[] {
  const seen = new Set<string>()
  const clean: string[] = []
  for (const topic of topics) {
    const trimmed = topic.trim().slice(0, 80)
    const key = trimmed.toLowerCase()
    if (!trimmed || seen.has(key)) continue
    seen.add(key)
    clean.push(trimmed)
  }
  return clean.slice(0, MAX_KNOWN_TOPICS)
}

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(() => parseProfile(readJson(localStorage, PROFILE_KEY)))

  useEffect(() => {
    document.documentElement.dataset.contrast = profile.contrast
    document.documentElement.dataset.text = profile.textScale
  }, [profile.contrast, profile.textScale])

  useEffect(() => {
    writeJson(localStorage, PROFILE_KEY, profile)
  }, [profile])

  const api = useMemo<ProfileApi>(
    () => ({
      ...profile,
      setKnownTopics: (topics) => setProfile((current) => ({ ...current, knownTopics: cleanKnownTopics(topics) })),
      setTextScale: (textScale) => setProfile((current) => ({ ...current, textScale })),
      setContrast: (contrast) => setProfile((current) => ({ ...current, contrast })),
      setRepresentation: (representation) => setProfile((current) => ({ ...current, representation })),
      setPersona: (persona) => setProfile((current) => ({ ...current, persona })),
      setGoalCompleted: (persona, completed) => setProfile((current) => {
        const otherGoals = current.completedGoals.filter((goal) => goal !== persona)
        return { ...current, completedGoals: completed ? [...otherGoals, persona] : otherGoals }
      }),
      resetGoals: () => setProfile((current) => ({ ...current, completedGoals: [] })),
    }),
    [profile],
  )

  return <ProfileContext.Provider value={api}>{children}</ProfileContext.Provider>
}

export function useProfile(): ProfileApi {
  const value = useContext(ProfileContext)
  if (!value) throw new Error('useProfile must be used inside ProfileProvider')
  return value
}
