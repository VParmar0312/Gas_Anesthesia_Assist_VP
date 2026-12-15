/**
 * S-034e: whether a failed model call may release its hold to $0 (supabase/functions/case-build/index.ts, resident and
 * evaluation paths alike). Hand-written and free of Deno APIs and of the SDK, so the app's tests run it with fake error
 * classes (expo/tests/release-hold.test.ts); the Edge Function passes the SDK's own classes.
 *
 * Only an answer from the API refusing the request (an APIError with an HTTP status 400-499) means nothing was billed.
 * In @anthropic-ai/sdk, APIConnectionError (and its subclass APIConnectionTimeoutError) and APIUserAbortError are
 * themselves subclasses of APIError with no status: the request may have reached the model, so the hold stays at the
 * worst case (overcounts, never undercounts). So do 5xx answers and anything that is not an APIError, and 408 (request
 * timeout, RequestTimeoutError) and 499 (client closed the request, ClientClosedRequestError): both are 4xx in SDK 1.18.0
 * but may follow work the model already did.
 */
export type ErrorClass = abstract new (...args: never[]) => unknown;

export type SdkErrors = {
  APIError: ErrorClass;
  APIConnectionError: ErrorClass;
  APIUserAbortError: ErrorClass;
};

export function releasable(e: unknown, sdk: SdkErrors): boolean {
  if (!(e instanceof sdk.APIError)) return false;
  // APIConnectionTimeoutError extends APIConnectionError, so this covers timeouts too.
  if (e instanceof sdk.APIConnectionError || e instanceof sdk.APIUserAbortError)
    return false;
  const status = (e as { status?: unknown }).status;
  return (
    typeof status === "number" &&
    Number.isInteger(status) &&
    status >= 400 &&
    status <= 499 &&
    status !== 408 &&
    status !== 499
  );
}
