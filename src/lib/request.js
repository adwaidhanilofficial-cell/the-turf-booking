// Bound network work without treating a timer as booking success.
export async function boundedRequest(operation, label, milliseconds = 25000) {
  let timer;
  try {
    return await Promise.race([
      Promise.resolve(operation),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Object.assign(new Error(`${label} timed out. Please try again.`), { code: 'request_timeout' })), milliseconds);
      }),
    ]);
  } finally { clearTimeout(timer); }
}
export function logBookingError(stage, error) {
  // Do not log session objects, tokens, phone numbers or booking payloads.
  console.error('[Turf booking]', { stage, code: error?.code, status: error?.status, message: error?.message });
}
