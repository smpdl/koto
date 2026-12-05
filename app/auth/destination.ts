const workspacePaths = new Set(['/', '/practice', '/speaking', '/writing', '/settings', '/profile']);

export function destination(value: unknown) {
  return typeof value === 'string' && workspacePaths.has(value) ? value : '/';
}

export function onboardingDestination(next: string) {
  return '/onboarding?next=' + encodeURIComponent(destination(next));
}
