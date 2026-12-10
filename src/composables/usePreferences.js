import { useLocalStorage } from '@vueuse/core'

// Keys are shared with the previous frontend; renaming one resets that setting for returning users.
const adult = useLocalStorage('adult', 0)
const nickname = useLocalStorage('config_nickname', 'anonymous')
const volume = useLocalStorage('player_volume', 100)
const quality = useLocalStorage('config_quality', -1)
const danmakuEnabled = useLocalStorage('danmaku_enabled', true)

export function usePreferences() {
  return { adult, nickname, volume, quality, danmakuEnabled }
}
