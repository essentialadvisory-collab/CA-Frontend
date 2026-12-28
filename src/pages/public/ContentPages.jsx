import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { SERVICES, SERVICES_BY_SLUG } from '../../content/services';
import { GUIDES, GUIDES_AUTHOR, GUIDES_BY_SLUG } from '../../content/guides';
import './ContentPages.css';

const postLink = (text) => `/post-requirement?q=${encodeURIComponent(text)}`;

function formatDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function useScrollTop(key) {
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [key]);
}

function Breadcrumbs({ items }) {
  return (
    <nav className="cp-crumbs" aria-label="Breadcrumb">
      <ol>
        {items.map((item, i) => (
          <li key={item.label}>
            {i < items.length - 1 ? <Link to={item.to}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function FaqList({ faqs, title = 'Frequently asked questions' }) {
  if (!faqs?.length) return null;
  return (
    <section className="cp-section" aria-labelledby="cp-faq-title">
      <h2 id="cp-faq-title">{title}</h2>
      <div className="cp-faq">
        {faqs.map((item) => (
          <details key={item.q} className="cp-faq-item">
            <summary>
              <h3>{item.q}</h3>
              <span className="cp-faq-toggle" aria-hidden="true" />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function CtaBox({ text, example }) {
  return (
    <aside className="cp-cta">
      <div>
        <h2>{text}</h2>
        <p>Post your requirement once and compare proposals from experienced professionals.</p>
      </div>
      <Link to={postLink(example)} className="cp-cta-btn">
        Post Your Requirement <span aria-hidden="true">→</span>
      </Link>
    </aside>
  );
}

const HOW_STEPS = [
  ['Post your requirement', 'Describe the work, timeline and any documents.'],
  ['Receive proposals', 'Matched professionals send their approach and fee.'],
  ['Compare & select', 'Review profiles, ask questions and hire the right fit.'],
  ['Track to completion', 'Follow progress, receive deliverables and leave feedback.'],
];

export function ServicesIndexPage() {
  useScrollTop('services');
  return (
    <main className="cp-page">
      <header className="cp-hero">
        <div className="cp-wrap">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Services' }]} />
          <h1>Professional Services for Businesses</h1>
          <p className="cp-lead">
            RightPro connects businesses in India with experienced Chartered Accountants, Company Secretaries, lawyers
            and consultants. Choose a service to see what is covered, or post your requirement directly.
          </p>
        </div>
      </header>
      <div className="cp-wrap cp-body">
        <ul className="cp-card-grid">
          {SERVICES.map((service) => (
            <li key={service.slug}>
              <Link to={`/services/${service.slug}`} className="cp-card">
                <h2>{service.name}</h2>
                <p>{service.description}</p>
                <span className="cp-card-more">View service →</span>
              </Link>
            </li>
          ))}
        </ul>
        <CtaBox text="Not sure which service you need?" example="I need help with: " />
      </div>
    </main>
  );
}

export function ServicePage() {
  const { slug } = useParams();
  const service = SERVICES_BY_SLUG[slug];
  useScrollTop(slug);
  if (!service) return <Navigate to="/services" replace />;
  const guides = service.guides.map((g) => GUIDES_BY_SLUG[g]).filter(Boolean);

  return (
    <main className="cp-page">
      <header className="cp-hero">
        <div className="cp-wrap">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Services', to: '/services' }, { label: service.name }]} />
          <h1>{service.h1}</h1>
          {service.intro.map((p) => (
            <p key={p} className="cp-lead">{p}</p>
          ))}
          <div className="cp-hero-actions">
            <Link to={postLink(service.example)} className="cp-cta-btn">
              Post Your Requirement <span aria-hidden="true">→</span>
            </Link>
            <span className="cp-hero-note">Work with {service.professionals}.</span>
          </div>
        </div>
      </header>

      <div className="cp-wrap cp-body">
        <section className="cp-section" aria-labelledby="cp-includes">
          <h2 id="cp-includes">What’s included in {service.name}</h2>
          <ul className="cp-feature-grid">
            {service.includes.map((item) => (
              <li key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="cp-section" aria-labelledby="cp-when">
          <h2 id="cp-when">When to hire</h2>
          <ul className="cp-checks">
            {service.whenToHire.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="cp-section" aria-labelledby="cp-how">
          <h2 id="cp-how">How hiring works on RightPro</h2>
          <ol className="cp-steps">
            {HOW_STEPS.map(([title, text]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <FaqList faqs={service.faqs} title={`${service.name}: frequently asked questions`} />

        {guides.length > 0 && (
          <section className="cp-section" aria-labelledby="cp-guides">
            <h2 id="cp-guides">Related guides</h2>
            <ul className="cp-links">
              {guides.map((g) => (
                <li key={g.slug}>
                  <Link to={`/guides/${g.slug}`}>{g.h1}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="cp-section" aria-labelledby="cp-related">
          <h2 id="cp-related">Related services</h2>
          <ul className="cp-links">
            {service.related.map((r) => SERVICES_BY_SLUG[r]).filter(Boolean).map((r) => (
              <li key={r.slug}>
                <Link to={`/services/${r.slug}`}>{r.name}</Link>
              </li>
            ))}
          </ul>
        </section>

        <CtaBox text={`Get proposals for ${service.name}`} example={service.example} />
      </div>
    </main>
  );
}

export function GuidesIndexPage() {
  useScrollTop('guides');
  return (
    <main className="cp-page">
      <header className="cp-hero">
        <div className="cp-wrap">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Guides' }]} />
          <h1>Business Compliance Guides</h1>
          <p className="cp-lead">
            Plain-English answers to the questions Indian businesses ask most about GST, company registration and annual
            compliance — written by the RightPro team.
          </p>
        </div>
      </header>
      <div className="cp-wrap cp-body">
        <ul className="cp-card-grid">
          {GUIDES.map((guide) => (
            <li key={guide.slug}>
              <Link to={`/guides/${guide.slug}`} className="cp-card">
                <h2>{guide.h1}</h2>
                <p>{guide.description}</p>
                <span className="cp-card-more">Read guide →</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

export function GuidePage() {
  const { slug } = useParams();
  const guide = GUIDES_BY_SLUG[slug];
  useScrollTop(slug);
  if (!guide) return <Navigate to="/guides" replace />;
  const service = SERVICES_BY_SLUG[guide.service];
  const others = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 4);

  return (
    <main className="cp-page">
      <header className="cp-hero">
        <div className="cp-wrap cp-wrap--narrow">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Guides', to: '/guides' }, { label: guide.h1 }]} />
          <h1>{guide.h1}</h1>
          <p className="cp-byline">
            By {GUIDES_AUTHOR} · Updated <time dateTime={guide.updated}>{formatDate(guide.updated)}</time>
          </p>
        </div>
      </header>

      <article className="cp-wrap cp-wrap--narrow cp-body cp-article">
        <section className="cp-answer" aria-label="Short answer">
          <h2>Short answer</h2>
          <p>{guide.answer}</p>
        </section>

        {guide.table && (
          <div className="cp-table-wrap">
            <table className="cp-table">
              <thead>
                <tr>
                  {guide.table.head.map((h, i) => (
                    <th key={h || i} scope="col">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {guide.table.rows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, i) => (i === 0 ? <th key={i} scope="row">{cell}</th> : <td key={i}>{cell}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {guide.sections.map((section) => (
          <section key={section.h} className="cp-section">
            <h2>{section.h}</h2>
            {section.paras?.map((p) => (
              <p key={p}>{p}</p>
            ))}
            {section.list && (
              <ul className="cp-list">
                {section.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <FaqList faqs={guide.faqs} />

        <p className="cp-disclaimer">
          This guide is general information, not legal or tax advice. Rules, limits and due dates change — confirm the
          current position for your case with a qualified professional.
        </p>

        {service && <CtaBox text={`Need help with ${service.name}?`} example={service.example} />}

        <section className="cp-section" aria-labelledby="cp-more">
          <h2 id="cp-more">More guides</h2>
          <ul className="cp-links">
            {others.map((g) => (
              <li key={g.slug}>
                <Link to={`/guides/${g.slug}`}>{g.h1}</Link>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </main>
  );
}
