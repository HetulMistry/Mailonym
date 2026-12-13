export async function getVersion(signal: AbortSignal): Promise<string> {
  const response = await fetch("/api/v1/version", { signal });
  if (!response.ok) throw new Error("Mailonym API unavailable");

  const payload: { version?: unknown } = await response.json();
  if (typeof payload?.version !== "string") {
    throw new Error("Invalid version response");
  }
  return payload.version;
}
