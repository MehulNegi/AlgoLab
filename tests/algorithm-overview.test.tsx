import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { algorithmRegistry } from '@/algorithms/registry';
import { sortingCategory } from '@/content/dsa';
import { getAlgorithmLesson } from '@/content/lessons/sorting';
import { createPlaybackController } from '@/execution/playback';
import AlgorithmOverview from '@/features/dsa/lesson/AlgorithmOverview';
import { lessonFrames } from '@/features/dsa/lesson/lessonFrames';
import { runRegisteredAlgorithm } from '@/features/visualizer/session';

function overview(id: string) {
  const entry = sortingCategory.entries.find((item) => item.id === id)!;
  return renderToStaticMarkup(
    <MemoryRouter>
      <AlgorithmOverview
        category={sortingCategory}
        entry={entry}
        registration={algorithmRegistry.get(id)}
        language="java"
      />
    </MemoryRouter>,
  );
}

describe.each(['bubble-sort', 'selection-sort', 'insertion-sort', 'merge-sort'])(
  '%s Overview',
  (id) => {
    it('renders the lesson, quiz, registry metadata, and language-aware navigation', () => {
      const markup = overview(id);
      const registration = algorithmRegistry.get(id)!;
      expect(markup).toContain('Guided walkthrough');
      expect(markup).toContain('Common mistakes');
      expect(markup).toContain('Knowledge check');
      expect(markup).toContain('Score');
      expect(markup).toContain('Reset quiz');
      expect(markup).toContain('Prerequisites');
      expect(markup).toContain('Related algorithms');
      expect(markup).toContain(registration.complexity!.best);
      expect(markup).toContain(registration.complexity!.worst);
      expect(markup).toContain(registration.complexity!.space);
      expect(markup).toContain(`/dsa/sorting/${id}?tab=visualize&amp;lang=java`);
      const quiz = getAlgorithmLesson(id)!.questions;
      expect(quiz.length).toBeGreaterThanOrEqual(3);
      expect(quiz.length).toBeLessThanOrEqual(5);
      for (const { options } of quiz) {
        expect(options.filter((option) => option.correct)).toHaveLength(1);
        expect(options.every((option) => option.feedback.trim().length > 0)).toBe(true);
      }
      expect(markup.match(/type="radio"/g)).toHaveLength(
        quiz.reduce((count, { options }) => count + options.length, 0),
      );
    });

    it('projects real trace moments and uses the shared previous, next, and reset controls', async () => {
      const registration = algorithmRegistry.get(id)!;
      const { input, moments } = getAlgorithmLesson(id)!.walkthrough;
      const trace = await runRegisteredAlgorithm(registration, input, { language: 'typescript' });
      const projected = lessonFrames(trace, moments);
      const controller = createPlaybackController(projected);
      expect(controller.getSnapshot().frame).toBe(trace.frameAt(0));
      controller.previous();
      expect(controller.getSnapshot().step).toBe(0);
      for (let step = 1; step <= projected.finalStep; step++) {
        controller.next();
        expect(controller.getSnapshot().frame).toBe(projected.frameAt(step));
        expect(moments[step].select(controller.getSnapshot().frame)).toBe(true);
      }
      expect(controller.getSnapshot().frame).toBe(trace.frameAt(trace.finalStep));
      controller.next();
      expect(controller.getSnapshot().step).toBe(projected.finalStep);
      controller.previous();
      expect(controller.getSnapshot().step).toBe(projected.finalStep - 1);
      controller.restart();
      expect(controller.getSnapshot().frame).toBe(trace.frameAt(0));
      controller.dispose();
    });
  },
);

it('shows the fallback for a planned algorithm and links to it in catalogue order', () => {
  const planned = overview('quick-sort');
  expect(planned).toContain('Implementation and lesson materials are planned.');
  expect(planned).not.toContain('Knowledge check');
  const insertion = overview('insertion-sort');
  expect(insertion).toContain('/dsa/sorting/selection-sort?lang=java');
  expect(insertion).toContain('/dsa/sorting/merge-sort?lang=java');
});

it('keeps the saved key and temporary duplicate in the Insertion Sort walkthrough', async () => {
  const { input, moments } = getAlgorithmLesson('insertion-sort')!.walkthrough;
  const trace = lessonFrames(
    await runRegisteredAlgorithm(algorithmRegistry.get('insertion-sort')!, input),
    moments,
  );
  const shift = trace.frameAt(
    moments.findIndex(({ title }) => title === 'Shift 3 one position right'),
  );
  expect(shift).toMatchObject({
    operation: 'shift',
    values: [3, 3, 2, 4],
    variables: { key: 1 },
    highlights: [0, 1],
  });
});
