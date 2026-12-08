import { create } from 'zustand'
import type { FilterId, MarkerId } from '../types'

interface MapState {
  selectedMarkerId: MarkerId | null
  activeFilters: FilterId[]
  selectMarker: (id: MarkerId | null) => void
  toggleFilter: (id: FilterId) => void
}

// Читать только через селекторы: useMapStore((s) => s.selectedMarkerId)
export const useMapStore = create<MapState>()((set) => ({
  selectedMarkerId: null,
  activeFilters: [],
  selectMarker: (id) => set({ selectedMarkerId: id }),
  toggleFilter: (id) =>
    set((state) => ({
      activeFilters: state.activeFilters.includes(id)
        ? state.activeFilters.filter((f) => f !== id)
        : [...state.activeFilters, id],
    })),
}))
