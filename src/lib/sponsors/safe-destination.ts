export function getApprovedSponsorDestination(value: string | null): URL | null {
  if (value === null) {
    return null;
  }

  let destination: URL;
  try {
    destination = new URL(value);
  } catch {
    return null;
  }

  if (
    destination.protocol !== "https:"
    || destination.hostname.length === 0
    || destination.username.length > 0
    || destination.password.length > 0
  ) {
    return null;
  }

  return destination;
}
