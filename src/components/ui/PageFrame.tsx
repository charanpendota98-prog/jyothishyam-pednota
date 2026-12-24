import React from 'react';

/**
 * డిజైన్ వ్యవస్థ — “ప్రతి పుట ఒకే నమూనా” (P2).
 *
 * ప్రతి పుట ఈ మూడు భాగాలతో నిర్మించబడుతుంది:
 *   1. PageFrame  — పుట శీర్షిక + ఉపశీర్షిక + ఒకే చోట చర్యలు (కూర్పు స్థిరం)
 *   2. SectionCard — ఒక విషయం, ఒక కార్డు; శీర్షిక 15px, వివరణ 13px
 *   3. ToolTile / StatPill — చిన్న సమాచారం; ప్రతి నొక్కు 44px కనిష్ఠ ఎత్తు
 *
 * నియమాలు: ఏ వచనమూ 13px కంటే చిన్నది కాదు (mono సంఖ్యలు 12px వరకు),
 * ప్రతి నొక్కు 44×44px, శీర్షికలు ఒకే స్థాయిలో (h1 → h2 → h3).
 */

type Lang = 'te' | 'en';

export function PageFrame({
  eyebrow, title, subtitle, actions, children, lang: _lang,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  lang?: Lang;
}) {
  return (
    <div className="page-frame">
      <header className="page-header">
        <div className="page-header-text">
          {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="page-subtitle">{subtitle}</p>}
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </header>
      <div className="page-body">{children}</div>
    </div>
  );
}

export function SectionCard({
  id, title, subtitle, action, children, className = '',
}: {
  id?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`ui-card ${className}`}>
      {(title || action) && (
        <div className="ui-card-head">
          <div className="min-w-0">
            {title && <h2 className="ui-card-title">{title}</h2>}
            {subtitle && <p className="ui-card-subtitle">{subtitle}</p>}
          </div>
          {action && <div className="ui-card-action">{action}</div>}
        </div>
      )}
      <div className="ui-card-body">{children}</div>
    </section>
  );
}

export function ToolTile({
  icon, label, description, onClick, badge, active,
}: {
  icon: React.ReactNode;
  label: React.ReactNode;
  description?: React.ReactNode;
  onClick?: () => void;
  badge?: React.ReactNode;
  active?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className="tool-tile" data-active={active || undefined}>
      <span className="tool-tile-icon" aria-hidden="true">{icon}</span>
      <span className="tool-tile-text">
        <span className="tool-tile-label">{label}</span>
        {description && <span className="tool-tile-desc">{description}</span>}
      </span>
      {badge && <span className="tool-tile-badge">{badge}</span>}
    </button>
  );
}

export function StatPill({ label, value, hint }: { label: React.ReactNode; value: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="stat-pill">
      <span className="stat-pill-value">{value}</span>
      <span className="stat-pill-label">{label}</span>
      {hint && <span className="stat-pill-hint">{hint}</span>}
    </div>
  );
}

export function InlineNotice({
  tone = 'info', children,
}: { tone?: 'info' | 'warn' | 'ok'; children: React.ReactNode }) {
  return <p className="inline-notice" data-tone={tone} role="status">{children}</p>;
}
