import { onScopeDispose, ref } from 'vue'

// The phone layout; main.css uses the same width in its @media rules.
export const PHONE_MEDIA_QUERY = '(max-width: 640px)'

// Whether a media query matches, kept up to date while the page is open.
export function useMediaQuery(query: string) {
  const media = window.matchMedia(query)
  const matches = ref(media.matches)

  function update(event: MediaQueryListEvent) {
    matches.value = event.matches
  }

  media.addEventListener('change', update)
  onScopeDispose(() => media.removeEventListener('change', update))

  return matches
}
