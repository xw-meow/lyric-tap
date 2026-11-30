import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'
import { Kbd } from './ui/kbd'

const shortcuts = [
  { label: '打点', keys: ['Space'] },
  { label: '播放 / 暂停', keys: ['K'] },
  { label: '选择上一句 / 下一句', keys: ['↑', '↓'] },
  { label: '编辑当前句', keys: ['Enter'] },
  { label: '微调 10ms', keys: ['[', ']'] },
  { label: '微调 100ms', keys: ['Shift', '[', ']'] },
  { label: '快退 / 快进', keys: ['J', 'L'] },
  { label: '撤销', keys: ['⌘', 'Z'] },
]

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="shortcuts-dialog">
        <DialogTitle>快捷键</DialogTitle>
        <DialogDescription>手不离键盘，把每一句落到拍子上。</DialogDescription>
        <div className="shortcut-grid">
          {shortcuts.map((shortcut) => (
            <div className="shortcut-row" key={shortcut.label}>
              <span>{shortcut.label}</span>
              <span className="shortcut-keys">
                {shortcut.keys.map((key) => (
                  <Kbd key={key}>{key}</Kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
