import type { AlgorithmSource } from '@/algorithms/registry';
import type { SourceLocation } from '@/execution/trace';

export function resolveSourceLine(
  source: AlgorithmSource | undefined,
  location: SourceLocation | undefined,
) {
  if (!source || !location || (location.file !== undefined && location.file !== source.file))
    return undefined;
  return Number.isSafeInteger(location.line) &&
    location.line >= 1 &&
    location.line <= source.text.split(/\r\n?|\n/).length
    ? location.line
    : undefined;
}

export type SourceView = 'algorithm' | 'instrumented';

export function resolveDisplayedLine(
  source: AlgorithmSource | undefined,
  location: SourceLocation | undefined,
  view: SourceView,
) {
  const line = resolveSourceLine(source, location);
  return line === undefined || view === 'instrumented' ? line : source?.algorithmView?.lines[line];
}

type TokenKind = 'comment' | 'string' | 'number' | 'keyword';
type Token = { text: string; kind?: TokenKind };

export function sourceLines(source: Pick<AlgorithmSource, 'language' | 'text'>): Token[][] {
  const lines: Token[][] = [[]];
  function append(text: string, kind?: TokenKind) {
    const pieces = text.split(/\r\n?|\n/);
    pieces.forEach((piece, index) => {
      if (index > 0) lines.push([]);
      if (piece) lines[lines.length - 1].push({ text: piece, kind });
    });
  }
  if (source.language === 'Plain text') {
    append(source.text);
    return lines;
  }

  const tokens =
    source.language === 'Python'
      ? /(#[^\r\n]*)|("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(\b(?:def|return|if|elif|else|for|in|while|break|continue|import|from|as|not|and|or|None|True|False|list|int)\b)/g
      : /(\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\r\n]*)|("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(\b(?:const|let|var|function|return|if|else|for|while|break|continue|export|import|from|type|interface|readonly|number|string|boolean|true|false|null|undefined|new|throw|class|extends|as|satisfies|void|public|static|final|int|implements)\b)/g;
  let offset = 0;
  for (const match of source.text.matchAll(tokens)) {
    append(source.text.slice(offset, match.index));
    append(match[0], match[1] ? 'comment' : match[2] ? 'string' : match[3] ? 'number' : 'keyword');
    offset = match.index + match[0].length;
  }
  append(source.text.slice(offset));
  return lines;
}
