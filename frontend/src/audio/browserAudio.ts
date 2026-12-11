import { reportError } from '../monitoring'
import type { MusicSourceDto, PlayerDto } from '../types/api'

export interface Stream {
  /** The stream to play; null stops playback. */
  url: string | null
  /** 0 to 1, as HTMLMediaElement expects. */
  volume: number
}

/** What this browser should play: the selected station while the player state says playing and playing here is on. */
export function desiredStream(player: PlayerDto | null, source: MusicSourceDto | null, playHere: boolean): Stream {
  const playing = playHere && player?.isPlaying === true && source !== null
  return { url: playing ? source.streamUrl : null, volume: (player?.volume ?? 0) / 100 }
}

let audio: HTMLAudioElement | null = null
let playingUrl: string | null = null
let retryOnGesture: (() => void) | null = null

const GESTURES = ['pointerdown', 'keydown'] as const

function clearRetry(): void {
  if (!retryOnGesture) return
  for (const name of GESTURES) document.removeEventListener(name, retryOnGesture)
  retryOnGesture = null
}

function start(element: HTMLAudioElement): void {
  element.play().catch((error: unknown) => {
    // Stopped or replaced meanwhile: the interrupted play() is expected.
    if (element !== audio) return
    if (!(error instanceof DOMException && error.name === 'NotAllowedError')) {
      reportError(error)
      return
    }
    // The browser blocks audio until the user interacts with the page (e.g. right after a reload): try again then.
    clearRetry()
    retryOnGesture = () => {
      clearRetry()
      if (element === audio) start(element)
    }
    for (const name of GESTURES) document.addEventListener(name, retryOnGesture)
  })
}

/**
 * Makes the one audio element match the stream. A stopped stream is dropped rather than paused,
 * so playing again starts at the live edge of the radio stream instead of an old buffer (as on the TV).
 */
export function applyStream(stream: Stream): void {
  if (stream.url !== playingUrl) {
    stopStream()
    if (stream.url) {
      audio = new Audio(stream.url)
      playingUrl = stream.url
      audio.volume = stream.volume
      start(audio)
    }
    return
  }
  if (audio) audio.volume = stream.volume
}

export function stopStream(): void {
  clearRetry()
  if (audio) {
    audio.pause()
    // Removing the source ends the network stream; pause alone keeps downloading it.
    audio.removeAttribute('src')
    audio.load()
  }
  audio = null
  playingUrl = null
}
