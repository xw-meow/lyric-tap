import type { MessageKey } from '../lib/i18n'
import { useI18n } from '../lib/i18n'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'
import { Kbd } from './ui/kbd'

interface ShortcutRow {
  labelKey: MessageKey
  keys: string[]
}

interface ShortcutGroup {
  titleKey: MessageKey
  rows: ShortcutRow[]
}

const GROUPS: ShortcutGroup[] = [
  {
    titleKey: 'shortcuts.groupPlayback',
    rows: [
      { labelKey: 'shortcuts.playPause', keys: ['K'] },
      { labelKey: 'shortcuts.skip', keys: ['J', 'L'] },
      { labelKey: 'common.fullscreenPreview', keys: ['P'] },
    ],
  },
  {
    titleKey: 'shortcuts.groupTiming',
    rows: [
      { labelKey: 'shortcuts.stamp', keys: ['Space'] },
      { labelKey: 'shortcuts.prevNext', keys: ['↑', '↓'] },
      { labelKey: 'shortcuts.nudge10', keys: ['[', ']'] },
      { labelKey: 'shortcuts.nudge100', keys: ['Shift', '[', ']'] },
      { labelKey: 'shortcuts.clearAndPrev', keys: ['⌫'] },
    ],
  },
  {
    titleKey: 'shortcuts.groupEdit',
    rows: [
      { labelKey: 'shortcuts.editCurrent', keys: ['Enter'] },
      { labelKey: 'common.undo', keys: ['⌘', 'Z'] },
      { labelKey: 'shortcuts.overview', keys: ['?'] },
      { labelKey: 'shortcuts.closeOverlay', keys: ['Esc'] },
    ],
  },
]

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t } = useI18n()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="shortcuts-dialog">
        <DialogTitle>{t('shortcuts.title')}</DialogTitle>
        <DialogDescription className="sr-only">{t('shortcuts.description')}</DialogDescription>
        <div className="shortcut-groups">
          {GROUPS.map((group) => (
            <section className="shortcut-group" key={group.titleKey}>
              <span className="shortcut-group-title">{t(group.titleKey)}</span>
              {group.rows.map((row) => (
                <div className="shortcut-row" key={row.labelKey}>
                  <span className="shortcut-label">{t(row.labelKey)}</span>
                  <span className="shortcut-keys">
                    {row.keys.map((key) => (
                      <Kbd key={key}>{key}</Kbd>
                    ))}
                  </span>
                </div>
              ))}
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
