import { isLocale, setLocale } from '#shared/i18n'

export default defineNitroPlugin(() => {
  const value = useRuntimeConfig().public.locale

  if (isLocale(value)) {
    setLocale(value)
  }
})
