import { useState } from 'react';
import type { Question } from '@/content/lessons/sorting';

export function KnowledgeCheck({ questions }: { questions: readonly Question[] }) {
  const [answers, setAnswers] = useState<Readonly<Partial<Record<number, number>>>>({});
  const answered = Object.keys(answers).length;
  const score = questions.filter(
    (question, index) => question.options[answers[index] ?? -1]?.correct,
  ).length;
  return (
    <>
      <div className="lesson-quiz-summary">
        <p aria-live="polite">
          Answered{' '}
          <strong>
            {answered}/{questions.length}
          </strong>
          <span aria-hidden="true"> · </span> Score{' '}
          <strong>
            {score}/{questions.length}
          </strong>
        </p>
        <button
          type="button"
          className="secondary-button"
          aria-disabled={!answered}
          onClick={() => setAnswers({})}
        >
          Reset quiz
        </button>
      </div>
      {questions.map(({ prompt, options }, index) => {
        const selected = answers[index];
        const result = selected === undefined ? undefined : options[selected];
        return (
          <fieldset key={prompt} className="lesson-question">
            <legend>
              {index + 1}. {prompt}
            </legend>
            {options.map((option, optionIndex) => (
              <label key={option.label}>
                <input
                  type="radio"
                  name={`lesson-question-${index}`}
                  checked={selected === optionIndex}
                  onChange={() => setAnswers((previous) => ({ ...previous, [index]: optionIndex }))}
                />
                {option.label}
              </label>
            ))}
            <div className="lesson-feedback" aria-live="polite">
              {result && (
                <p data-result={result.correct ? 'correct' : 'incorrect'}>
                  <strong>{result.correct ? 'Correct.' : 'Try again.'}</strong> {result.feedback}
                </p>
              )}
            </div>
          </fieldset>
        );
      })}
    </>
  );
}
