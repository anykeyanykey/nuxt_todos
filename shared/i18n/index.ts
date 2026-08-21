import { en } from './en'
import { ru, type MessageKey } from './ru'

export type { MessageKey }
export type Locale = 'ru' | 'en'

export const DEFAULT_LOCALE: Locale = 'ru'

const catalogs: Record<Locale, Record<MessageKey, string>> = { ru, en }

const PLACEHOLDER = /\{(\w+)\}/g

let locale: Locale = DEFAULT_LOCALE

export function isLocale(value: unknown): value is Locale {
  return value === 'ru' || value === 'en'
}

export function getLocale(): Locale {
  return locale
}

export function setLocale(next: Locale): void {
  locale = next
}

/** BCP 47 tag for Intl (dates, numbers). */
export function localeTag(value: Locale = locale): string {
  return value === 'en' ? 'en-US' : 'ru-RU'
}

export function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) {
    return template
  }

  return template.replace(PLACEHOLDER, (match, name: string) => {
    const value = params[name]

    return value === undefined ? match : String(value)
  })
}

/**
 * Resolve a UI string for the active locale. Unknown keys fall back to Russian,
 * then to the key itself so a missing translation is obvious, not silent.
 */
export function t(key: MessageKey, params?: Record<string, string | number>): string {
  const text = catalogs[locale][key] ?? catalogs[DEFAULT_LOCALE][key] ?? key

  return interpolate(text, params)
}
