import { useEffect, useEffectEvent } from 'react'

const useBackToClose = (open: boolean, onClose: () => void) => {
  const Close = useEffectEvent(onClose)

  useEffect(() => {
    if (!open || !('CloseWatcher' in window)) return

    const watcher = new CloseWatcher()
    watcher.onclose = () => Close()
    return () => watcher.destroy()
  }, [open])
}

export { useBackToClose }
