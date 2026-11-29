export function getReturnTo(location) {
  const query = new URLSearchParams(location.search)
  const candidate = location.state?.returnTo || query.get('returnTo') || '/my-account'
  if (!candidate.startsWith('/') || candidate.startsWith('//') || candidate.includes('\\')) return '/my-account'
  return candidate
}

export function withReturnTo(path, returnTo) {
  const query = new URLSearchParams({ returnTo })
  return `${path}?${query.toString()}`
}
