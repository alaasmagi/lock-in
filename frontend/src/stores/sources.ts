import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { MusicSourceDto } from '../types/api'

export const useSourcesStore = defineStore('sources', () => {
  const sources = ref<MusicSourceDto[]>([])

  const byId = computed(() => new Map(sources.value.map((source) => [source.id, source])))

  function apply(list: MusicSourceDto[]): void {
    sources.value = list
  }

  return { sources, byId, apply }
})
