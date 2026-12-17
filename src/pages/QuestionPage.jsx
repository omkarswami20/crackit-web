import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  useGetQuestionQuery,
  useGetQuestionsQuery,
  useLazyGetAnswerQuery,
  useLazyGetHintQuery,
  useReviewMutation,
  useSubmitMutation,
} from '../api/apiSlice.js';
import { runTests } from '../hooks/runTests.js';
import { Markdown } from '../lib/markdown.jsx';
import { TYPE_META } from '../lib/meta.js';
import { Badge, ErrorBox, Loading } from '../components/ui.jsx';
import TestResults from '../components/TestResults.jsx';
import Confetti from '../components/Confetti.jsx';
import InterviewAnswer from '../components/InterviewAnswer.jsx';

// The editor is large, so it loads only when a coding question is opened.
const CodeEditor = lazy(() => import('../components/CodeEditor.jsx'));

const show = (value) => JSON.stringify(value);

// ---------- theory (flashcard and concept) ----------

const RATINGS = [
  ['again', 'Again', 'I did not know it'],
  ['hard', 'Hard', 'I knew part of it'],
  ['good', 'Good', 'I knew it'],
  ['easy', 'Easy', 'Instant'],
];

// After the answer is shown, the user rates how well they knew it. The server schedules the next review.
function RateRecall({ id }) {
  const [review] = useReviewMutation();
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  async function rate(rating) {
    setError(null);
    try {
      // Saving a rating also refreshes the cached daily plan and progress.
      setResult(await review({ id, rating }).unwrap());
    } catch (e) {
      setError(e);
    }
  }

  if (result) {
    return (
      <p className="result pass" role="status">
        Saved. {result.intervalDays === 0 ? 'You will see this again today.' : `Next review in ${result.intervalDays} day${result.intervalDays === 1 ? '' : 's'}.`}
      </p>
    );
  }
  return (
    <div className="rate">
      <h3>How well did you know it?</h3>
      <div className="row">
        {RATINGS.map(([value, label, hint]) => (
          <button key={value} className="btn" title={hint} onClick={() => rate(value)}>
            {label}
          </button>
        ))}
      </div>
      {error && <p className="error-text">{error.message}</p>}
    </div>
  );
}

function TheoryQuestion({ q }) {
  const [fetchAnswer] = useLazyGetAnswerQuery();
  const [answer, setAnswer] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function reveal() {
    setBusy(true);
    setError(null);
    try {
      setAnswer(await fetchAnswer(q.id).unwrap());
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {!answer && (
        <>
          <p className="muted">Say your answer out loud first, then check how you did.</p>
          <button className="btn primary" onClick={reveal} disabled={busy}>
            {busy ? 'Loading...' : 'Show answer'}
          </button>
        </>
      )}
      {error && <ErrorBox error={error} onRetry={reveal} />}
      {answer?.interview && (
        <>
          <InterviewAnswer type={q.type} answer={answer} />
          <RateRecall id={q.id} />
        </>
      )}
      {answer && !answer.interview && (
        <div className="answer">
          <p className="short">{answer.shortAnswer}</p>
          {answer.answer && (
            <>
              <h3>{q.type === 'flashcard' ? 'What it means' : 'Explanation'}</h3>
              <Markdown text={answer.answer} />
            </>
          )}
          {answer.example && (
            <>
              <h3>Example</h3>
              {q.type === 'concept' ? <pre>{answer.example}</pre> : <Markdown text={answer.example} />}
            </>
          )}
          {answer.useCase && (
            <>
              <h3>Real use case</h3>
              <Markdown text={answer.useCase} />
            </>
          )}
          {answer.followUp && (
            <>
              <h3>Common follow-up</h3>
              <Markdown text={answer.followUp} />
            </>
          )}
          <RateRecall id={q.id} />
        </div>
      )}
    </div>
  );
}

// ---------- coding ----------

function CodingQuestion({ q }) {
  const [submitCode] = useSubmitMutation();
  const [fetchHint] = useLazyGetHintQuery();
  const [fetchAnswer] = useLazyGetAnswerQuery();
  const draftKey = `ip.draft.${q.id}`;
  const [code, setCode] = useState(() => localStorage.getItem(draftKey) ?? q.starterCode);
  const [outcome, setOutcome] = useState(null);
  const [running, setRunning] = useState(false);
  const [graded, setGraded] = useState(null);
  const [grading, setGrading] = useState(false);
  const [hints, setHints] = useState([]);
  const [solution, setSolution] = useState(null);
  const [notice, setNotice] = useState('');
  const codeRef = useRef(code);
  codeRef.current = code;

  const onChange = useCallback(
    (value) => {
      setCode(value);
      localStorage.setItem(draftKey, value);
    },
    [draftKey]
  );

  const run = useCallback(async () => {
    setRunning(true);
    setOutcome(await runTests({ code: codeRef.current, functionName: q.functionName, tests: q.testCases }));
    setRunning(false);
  }, [q]);

  // Server-side grading runs every test, including the hidden ones.
  async function submit() {
    setGrading(true);
    setNotice('');
    try {
      // `at` makes every submit a new result, so the confetti plays again on a repeat pass.
      setGraded({ ...(await submitCode({ id: q.id, code: codeRef.current }).unwrap()), at: Date.now() });
    } catch (e) {
      setNotice(e.message);
    } finally {
      setGrading(false);
    }
  }

  async function nextHint() {
    setNotice('');
    try {
      const h = await fetchHint({ id: q.id, n: hints.length + 1 }).unwrap();
      setHints((list) => [...list, h]);
    } catch (e) {
      setNotice(e.message);
    }
  }

  async function showSolution() {
    if (!window.confirm('Try it yourself first. Show the solution now?')) return;
    setNotice('');
    try {
      setSolution(await fetchAnswer(q.id).unwrap());
    } catch (e) {
      setNotice(e.message);
    }
  }

  function reset() {
    if (!window.confirm('Replace your code with the starter code?')) return;
    localStorage.removeItem(draftKey);
    setCode(q.starterCode);
  }

  return (
    <div className="split">
      <section className="panel">
        <h3>Constraints</h3>
        <Markdown text={q.constraints} />
        <h3>Visible test cases</h3>
        <ul className="tests plain">
          {q.testCases.map((t, i) => (
            <li key={i}>
              <code>
                {q.functionName}({t.input.map(show).join(', ')})
              </code>{' '}
              &rarr; <code>{show(t.expected)}</code>
            </li>
          ))}
        </ul>
        {q.hiddenTestCaseCount > 0 && (
          <p className="muted small">{q.hiddenTestCaseCount} more hidden tests are checked when you press Submit.</p>
        )}
      </section>

      <section className="panel">
        <h3>Your code</h3>
        <Suspense fallback={<Loading label="Loading editor..." />}>
          <CodeEditor value={code} onChange={onChange} onRun={run} />
        </Suspense>
        <div className="row">
          <button className="btn primary" onClick={run} disabled={running}>
            {running ? 'Running...' : 'Run tests'}
          </button>
          <button className="btn primary" onClick={submit} disabled={grading}>
            {grading ? 'Grading...' : 'Submit'}
          </button>
          <button className="btn" onClick={nextHint} disabled={hints.length >= q.hintCount}>
            Hint ({hints.length}/{q.hintCount})
          </button>
          <button className="btn" onClick={reset}>
            Reset
          </button>
          <button className="btn ghost" onClick={showSolution} disabled={Boolean(solution)}>
            Show solution
          </button>
        </div>
        <p className="muted small">Tip: Ctrl + Enter (or Cmd + Enter) runs the tests.</p>
        {notice && <p className="error-text">{notice}</p>}

        <TestResults outcome={outcome} functionName={q.functionName} />

        {graded?.passed && !graded.error && <Confetti key={graded.at} />}
        {graded && (
          <div className={`result ${graded.passed ? 'pass' : 'fail'}`} role="status">
            {graded.error
              ? graded.error
              : graded.passed
                ? `Accepted. All ${graded.total} tests passed (including hidden). Marked as solved.`
                : `${graded.passedCount} of ${graded.total} tests passed (hidden tests included). Keep going.`}
          </div>
        )}

        {hints.map((h) => (
          <div className="hint" key={h.number}>
            <strong>
              Hint {h.number}/{h.total}:
            </strong>{' '}
            {h.hint}
          </div>
        ))}

        {solution && (
          <div className="answer">
            <h3>Approach</h3>
            <p>{solution.approach}</p>
            <h3>Solution</h3>
            <pre>{solution.solutionCode}</pre>
            <h3>Explanation</h3>
            <p>{solution.explanation}</p>
            <p>
              <Badge>Time {solution.timeComplexity}</Badge> <Badge>Space {solution.spaceComplexity}</Badge>
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

// ---------- page ----------

export default function QuestionPage() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const scope = Object.fromEntries(search.entries());
  const scopeKey = search.toString();

  const question = useGetQuestionQuery(id);
  // The list this question belongs to, for Previous / Next. Cached, so moving through a list is instant.
  const siblings = useGetQuestionsQuery({ ...scope, limit: 100 });
  const nav = useMemo(() => {
    const items = siblings.data?.items;
    if (!items) return null;
    const index = items.findIndex((item) => item.id === id);
    return { prev: items[index - 1]?.id, next: items[index + 1]?.id, position: index + 1, total: items.length };
  }, [siblings.data, id]);

  // Remember the last question for the dashboard's "Continue" button.
  useEffect(() => {
    if (question.data?.question) {
      localStorage.setItem(
        'ip.last',
        JSON.stringify({ title: question.data.question.title, path: `/question/${id}?${scopeKey}` })
      );
    }
  }, [question.data, id, scopeKey]);

  if (question.isLoading) return <Loading />;
  if (question.error) return <ErrorBox error={question.error} onRetry={question.refetch} />;

  const q = question.data.question;
  const to = (target) => `/question/${target}?${scopeKey}`;
  const backTo = scope.topic ? `/track/${scope.track}/${scope.topic}` : scope.type ? `/practice/${scope.type}` : '/';

  return (
    <div className={q.type === 'coding' ? '' : 'reading'}>
      <p className="crumbs">
        <Link to={backTo}>&larr; Back to list</Link>
        {nav && nav.position > 0 && (
          <span className="muted">
            {' '}
            · {nav.position} of {nav.total}
          </span>
        )}
      </p>

      <div className="card">
        <p>
          <Badge>{TYPE_META[q.type]?.label ?? q.type}</Badge> <Badge tone={q.difficulty}>{q.difficulty}</Badge>
        </p>
        <h1>{q.title}</h1>
        <Markdown text={q.prompt} />
      </div>

      <div key={q.id} className="question-body">
        {q.type === 'coding' ? <CodingQuestion q={q} /> : <TheoryQuestion q={q} />}
      </div>

      <div className="pager">
        {nav?.prev ? (
          <Link className="btn" to={to(nav.prev)}>
            &larr; Previous
          </Link>
        ) : (
          <span />
        )}
        {nav?.next ? (
          <Link className="btn primary" to={to(nav.next)}>
            Next &rarr;
          </Link>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}
