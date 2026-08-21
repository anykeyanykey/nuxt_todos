/** Primary modifier for editor shortcuts: ⌘ on Apple, Ctrl elsewhere. */
export function shortcutMod(): string {
  if (!import.meta.client) {
    return 'Ctrl'
  }

  return /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl'
}

export function shortcutUndo(): string {
  return `${shortcutMod()}+Z`
}

export function shortcutRedo(): string {
  return `${shortcutMod()}+Shift+Z`
}
