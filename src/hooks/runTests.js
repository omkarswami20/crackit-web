// Runs code in a Web Worker so an infinite loop cannot freeze the page.
// Resolves with { results } | { error } | { timeout: true }.
export function runTests({ code, functionName, tests, timeoutMs = 3000 }) {
  return new Promise((resolve) => {
    const worker = new Worker(new URL('../workers/runner.worker.js', import.meta.url), { type: 'module' });
    const finish = (value) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(value);
    };
    const timer = setTimeout(() => finish({ timeout: true }), timeoutMs);
    worker.onmessage = (event) => finish(event.data);
    worker.onerror = (event) => finish({ error: event.message || 'The code could not run' });
    worker.postMessage({ code, functionName, tests });
  });
}
