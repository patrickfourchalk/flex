/**
 * Shared two-minute timeout for session creation and calendar loading.
 * A timeout does not cancel the underlying local operation; callers reconcile
 * persisted state before retrying a timed-out session creation.
 */
export const SESSION_OPERATION_TIMEOUT_MS = 2 * 60 * 1000;

/** Resolve an operation within two minutes or reject with a user-safe message. */
export function withSessionTimeout<T>(
  operation: Promise<T>,
  label: "session creation" | "calendar display",
  timeoutMs = SESSION_OPERATION_TIMEOUT_MS
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timed out after two minutes. Try again.`));
    }, timeoutMs);
  });
  return Promise.race([operation, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}
