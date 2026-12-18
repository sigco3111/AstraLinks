// Resolve public assets relative to the Vite entry (including Pages project sites).
export const assetUrl = (path) => new URL(import.meta.env.BASE_URL + path, window.location.href).href
