const show = (value) => JSON.stringify(value);

// Shows the outcome of a test run: all passed, some failed, an error, or a timeout.
export default function TestResults({ outcome, functionName }) {
  if (!outcome) return null;

  if (outcome.timeout) {
    return (
      <div className="result fail" role="status">
        Timed out after 3 seconds. Check for an infinite loop.
      </div>
    );
  }
  if (outcome.error) {
    return (
      <div className="result fail" role="status">
        Error: {outcome.error}
      </div>
    );
  }

  const { results } = outcome;
  const passed = results.filter((r) => r.passed).length;
  const allPassed = passed === results.length;

  return (
    <div aria-live="polite">
      <div className={`result ${allPassed ? 'pass' : 'fail'}`}>
        {allPassed ? 'All ' : ''}
        {passed} of {results.length} visible tests passed
      </div>
      <ul className="tests">
        {results.map((r, i) => (
          <li key={i} className={r.passed ? 'ok' : 'bad'} style={{ '--i': i }}>
            <strong>{r.passed ? 'PASS' : 'FAIL'}</strong>{' '}
            <code>
              {functionName}({r.input.map(show).join(', ')})
            </code>
            {!r.passed && (
              <div className="detail">
                expected <code>{show(r.expected)}</code> but got <code>{r.error ?? show(r.actual)}</code>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
