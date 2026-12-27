import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { LEGAL_DOCS, LEGAL_LINKS, parseLegalText } from './legalDocs';
import './LegalPage.css';

function Block({ block }) {
  switch (block.type) {
    case 'part':
      return <h2 className="legal-part" id={block.id}>{block.text}</h2>;
    case 'section':
      return (
        <h2 className="legal-section" id={block.id}>
          {block.num && <span className="legal-num">{block.num}.</span>}
          {block.text}
        </h2>
      );
    case 'subhead':
      return (
        <h3 className="legal-subhead">
          <span className="legal-num">{block.num}</span>
          {block.text}
        </h3>
      );
    case 'group':
      return <h4 className="legal-group">{block.num}. {block.text}</h4>;
    case 'clause':
      return (
        <p className="legal-clause">
          <span className="legal-num">{block.num}</span>
          <span>{block.text}</span>
        </p>
      );
    case 'list':
      return (
        <ul className={`legal-list legal-list-${block.kind}`}>
          {block.items.map((item) => (
            <li key={item.marker}>
              <span className="legal-marker">{item.marker}</span>
              <span>{item.body}</span>
            </li>
          ))}
        </ul>
      );
    default:
      return <p className="legal-para">{block.text}</p>;
  }
}

export default function LegalPage({ docKey }) {
  const doc = LEGAL_DOCS[docKey];
  const { title, meta, blocks } = useMemo(() => parseLegalText(doc.text), [doc.text]);
  const contents = blocks.filter((b) => b.type === 'section' && b.num);

  useEffect(() => {
    document.title = `${doc.label} | RIGHTPRO`;
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [doc.label]);

  return (
    <main className="legal-page">
      <header className="legal-hero">
        <div className="legal-wrap">
          <nav className="legal-tabs" aria-label="Legal documents">
            {LEGAL_LINKS.map((l) => (
              <Link key={l.path} to={l.path} className={l.path === doc.path ? 'is-active' : ''} aria-current={l.path === doc.path ? 'page' : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
          <p className="legal-brand">RIGHTPRO</p>
          <h1>{title}</h1>
          <dl className="legal-meta">
            {meta.map((m) => (
              <div key={m.key}>
                <dt>{m.key}</dt>
                <dd>{m.key === 'Website' ? <a href={m.value}>{m.value.replace(/^https?:\/\//, '')}</a> : m.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div className="legal-wrap legal-layout">
        {contents.length > 4 && (
          <aside className="legal-toc" aria-label="Contents">
            <p>Contents</p>
            <ol>
              {contents.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>
                    <span>{s.num}.</span> {s.text}
                  </a>
                </li>
              ))}
            </ol>
          </aside>
        )}
        <article className="legal-body">
          {blocks.map((block, i) => (
            <Block key={i} block={block} />
          ))}
          <footer className="legal-end">
            <p>Related documents:</p>
            {LEGAL_LINKS.filter((l) => l.path !== doc.path).map((l) => (
              <Link key={l.path} to={l.path}>{l.label}</Link>
            ))}
            <Link to="/">Back to home</Link>
          </footer>
        </article>
      </div>
    </main>
  );
}
