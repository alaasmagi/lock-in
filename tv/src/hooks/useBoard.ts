import { useSyncExternalStore } from 'react'
import { getBoard, subscribe, type Board } from '../board/boardStore'

export function useBoard(): Board {
  return useSyncExternalStore(subscribe, getBoard)
}
