type Listener = (message: string) => void

let listeners: Listener[] = []

export function toast(message: string): void {
  for (const listener of listeners) listener(message)
}

export function subscribeToast(listener: Listener): () => void {
  listeners.push(listener)
  return () => {
    listeners = listeners.filter((item) => item !== listener)
  }
}
