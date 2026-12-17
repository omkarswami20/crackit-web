import { useState } from 'react';
import { Markdown, renderInline } from '../lib/markdown.jsx';

// The answer to a theory question, laid out the way you actually use it in an interview:
// what to say, the same idea in Hinglish, the basics underneath, follow-ups, and what not to say.
export default function InterviewAnswer({ type, answer }) {
  const { interview: i } = answer;
  const [copied, setCopied] = useState(false);
  const isFlashcard = type === 'flashcard';

  async function copy() {
    try {
      await navigator.clipboard.writeText(i.say);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard can be blocked; the text is still on screen */
    }
  }

  return (
    <div className="answer">
      <section className="say" aria-labelledby="say-h">
        <div className="say-head">
          <h3 id="say-h">Say this in the interview</h3>
          <button className="btn small ghost" onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <p className="say-text">{renderInline(i.say)}</p>
        {answer.shortAnswer && !isFlashcard && (
          <p className="oneline">
            <span>In one line</span> {renderInline(answer.shortAnswer)}
          </p>
        )}
      </section>

      {i.hinglish && (
        <section className="block hinglish" aria-labelledby="hing-h">
          <h3 id="hing-h">Samjho (Hinglish)</h3>
          <p>{renderInline(i.hinglish)}</p>
        </section>
      )}

      {i.basics.length > 0 && (
        <section className="block" aria-labelledby="basics-h">
          <h3 id="basics-h">Basics you should know</h3>
          <ul className="basics">
            {i.basics.map((b) => (
              <li key={b}>{renderInline(b)}</li>
            ))}
          </ul>
        </section>
      )}

      {answer.example && (
        <section className="block" aria-labelledby="ex-h">
          <h3 id="ex-h">Example</h3>
          {isFlashcard ? <Markdown text={answer.example} /> : <pre>{answer.example}</pre>}
        </section>
      )}

      {i.followUps.length > 0 && (
        <section className="block" aria-labelledby="fu-h">
          <h3 id="fu-h">They will ask next</h3>
          <div className="followups">
            {i.followUps.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{renderInline(f.a)}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {i.avoid.length > 0 && (
        <section className="block avoid" aria-labelledby="avoid-h">
          <h3 id="avoid-h">Avoid saying</h3>
          <ul>
            {i.avoid.map((a) => (
              <li key={a}>{renderInline(a)}</li>
            ))}
          </ul>
        </section>
      )}

      {(answer.answer || answer.useCase) && (
        <details className="deep">
          <summary>Deep dive and real use case</summary>
          {answer.answer && <Markdown text={answer.answer} />}
          {answer.useCase && (
            <>
              <h3>Real use case</h3>
              <Markdown text={answer.useCase} />
            </>
          )}
        </details>
      )}
    </div>
  );
}
