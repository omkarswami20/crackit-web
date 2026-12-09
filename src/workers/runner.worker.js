// Runs the learner's code against test cases inside a Web Worker.
// The page terminates this worker if the code runs too long (for example an infinite loop).
import { deepEqual } from '../lib/deepEqual.js';

self.onmessage = (event) => {
  const { code, functionName, tests } = event.data;
  let fn;
  try {
    fn = new Function(`${code}\nreturn ${functionName};`)();
    if (typeof fn !== 'function') throw new Error(`Function ${functionName} was not found`);
  } catch (error) {
    self.postMessage({ error: error.message });
    return;
  }

  const results = tests.map((test) => {
    try {
      const actual = fn(...JSON.parse(JSON.stringify(test.input)));
      const clean = actual === undefined ? undefined : JSON.parse(JSON.stringify(actual));
      return { passed: deepEqual(clean, test.expected), input: test.input, expected: test.expected, actual: clean };
    } catch (error) {
      return { passed: false, input: test.input, expected: test.expected, error: error.message };
    }
  });
  self.postMessage({ results });
};
