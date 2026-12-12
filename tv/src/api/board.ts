import { apiRequest } from './client'
import type { PlayerDto, StateDto, TimerDto } from './types'

export type TimerCommand = 'start' | 'pause' | 'resume' | 'skip'

export const getState = () => apiRequest<StateDto>('GET', '/api/v1/state')

export const sendTimerCommand = (command: TimerCommand, concurrencyToken: string) =>
  apiRequest<TimerDto>('POST', `/api/v1/timer/${command}`, { ifMatch: concurrencyToken })

export const playMusic = (concurrencyToken: string) =>
  apiRequest<PlayerDto>('POST', '/api/v1/player/play', { ifMatch: concurrencyToken })

export const pauseMusic = (concurrencyToken: string) =>
  apiRequest<PlayerDto>('POST', '/api/v1/player/pause', { ifMatch: concurrencyToken })

export const selectSource = (sourceId: string, concurrencyToken: string) =>
  apiRequest<PlayerDto>('PUT', '/api/v1/player/source', { body: { sourceId }, ifMatch: concurrencyToken })
