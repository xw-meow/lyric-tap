import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'
import { Kbd } from './ui/kbd'

const groups = [
  {
    title: '播放',
    rows: [
      { label: '播放 / 暂停', keys: ['K'] },
      { label: '快退 / 快进', keys: ['J', 'L'] },
      { label: '全屏预览', keys: ['P'] },
    ],
  },
  {
    title: '打点',
    rows: [
      { label: '给当前句打点', keys: ['Space'] },
      { label: '上一句 / 下一句', keys: ['↑', '↓'] },
      { label: '微调 10ms', keys: ['[', ']'] },
      { label: '微调 100ms', keys: ['Shift', '[', ']'] },
      { label: '清除时间并选上一句', keys: ['⌫'] },
    ],
  },
  {
    title: '编辑',
    rows: [
      { label: '编辑当前句', keys: ['Enter'] },
      { label: '撤销', keys: ['⌘', 'Z'] },
      { label: '快捷键一览', keys: ['?'] },
      { label: '关闭浮层', keys: ['Esc'] },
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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="shortcuts-dialog">
        <DialogTitle>快捷键</DialogTitle>
        <DialogDescription className="sr-only">编辑器键盘快捷键一览</DialogDescription>
        <div className="shortcut-groups">
          {groups.map((group) => (
            <section className="shortcut-group" key={group.title}>
              <span className="shortcut-group-title">{group.title}</span>
              {group.rows.map((row) => (
                <div className="shortcut-row" key={row.label}>
                  <span className="shortcut-label">{row.label}</span>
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
