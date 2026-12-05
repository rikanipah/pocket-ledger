import { ICON_MAP, ICON_NAMES, COLOR_PRESETS } from '../lib/icons'

export function IconColorPicker({
  icon,
  color,
  onIcon,
  onColor,
}: {
  icon: string
  color: string
  onIcon: (name: string) => void
  onColor: (hex: string) => void
}) {
  return (
    <div>
      <div className="no-scrollbar max-h-[132px] overflow-y-auto rounded-xl bg-canvas/60 p-2">
        <div className="grid grid-cols-8 gap-1">
          {ICON_NAMES.map((name) => {
            const Icon = ICON_MAP[name]
            const active = name === icon
            return (
              <button
                key={name}
                type="button"
                onClick={() => onIcon(name)}
                aria-label={name}
                className={`flex aspect-square items-center justify-center rounded-lg transition ${
                  active ? 'bg-white shadow-[0_0_0_2px_#0F172A]' : 'text-ink-soft hover:bg-white/80'
                }`}
                style={active ? { color } : undefined}
              >
                <Icon size={15} strokeWidth={2.1} />
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2">
        {COLOR_PRESETS.map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => onColor(hex)}
            aria-label={hex}
            className={`h-6 w-6 rounded-full transition active:scale-90 ${
              hex === color ? 'ring-2 ring-ink/70 ring-offset-2' : ''
            }`}
            style={{ backgroundColor: hex }}
          />
        ))}
      </div>
    </div>
  )
}
