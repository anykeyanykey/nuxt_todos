import { DEFAULT_LOCALE, isLocale, setLocale } from '#shared/i18n'

export default defineNuxtPlugin(() => {
  const value = useRuntimeConfig().public.locale
  const locale = isLocale(value) ? value : DEFAULT_LOCALE

  setLocale(locale)
  useHead({ htmlAttrs: { lang: locale } })
})
