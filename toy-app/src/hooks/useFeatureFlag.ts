export function useFeatureFlag(): boolean {
  return new URLSearchParams(window.location.search).get('flag') === 'on'
}
