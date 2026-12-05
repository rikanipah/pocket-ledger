import { createElement } from 'react'
import { resolveIcon } from '../lib/icons'

export function AppIcon({
  name,
  size,
  strokeWidth,
  className,
}: {
  name?: string
  size?: number
  strokeWidth?: number
  className?: string
}) {
  return createElement(resolveIcon(name), { size, strokeWidth, className })
}
