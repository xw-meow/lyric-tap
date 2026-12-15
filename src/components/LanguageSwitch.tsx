import { useI18n, type Language } from '../lib/i18n'
import { cn } from '../lib/utils'

const OPTIONS: Array<{ value: Language; label: string }> = [
  { value: 'zh', label: '中' },
  { value: 'en', label: 'EN' },
]

export function LanguageSwitch({ className }: { className?: string }) {
  const { lang, setLanguage, t } = useI18n()

  return (
    <div className={cn('lang-switch', className)} role="group" aria-label={t('lang.switch')}>
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={cn('lang-option', lang === option.value && 'is-active')}
          aria-label={option.value === 'zh' ? t('lang.zhName') : t('lang.enName')}
          aria-pressed={lang === option.value}
          onClick={(event) => {
            setLanguage(option.value)
            if (event.detail > 0) event.currentTarget.blur()
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
