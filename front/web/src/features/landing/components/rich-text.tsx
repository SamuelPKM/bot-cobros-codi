import type { ReactNode } from 'react';

/**
 * Muestra el texto de content.ts con dos marcas sencillas: `**negritas**` y
 * `[texto](https://...)` para enlaces. Todo lo demás sale tal cual (nunca como HTML).
 */
export function RichText({
  text,
  linkClassName = 'font-semibold text-pine underline underline-offset-2',
}: {
  text: string;
  /** Clase de los enlaces; la landing usa la del kit (`link`). */
  linkClassName?: string;
}) {
  const parts: ReactNode[] = [];
  const pattern = /\*\*(.+?)\*\*|\[(.+?)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    if (match[1] !== undefined) {
      parts.push(<b key={match.index}>{match[1]}</b>);
    } else {
      const href = match[3];
      const external = href.startsWith('http');
      parts.push(
        <a
          key={match.index}
          href={href}
          className={linkClassName}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {match[2]}
        </a>,
      );
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
