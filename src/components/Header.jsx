import React from 'react';
import Icon from './Icon.jsx';

export default function Header({ title = 'Smart City', subtitle = 'Міська інфраструктура', source = 'Навчальний режим' }) {
  return <header className="site-header"><div className="container header-row">
    <a className="brand" href="#top"><span className="brand-icon"><Icon /></span><span><strong>{title}</strong><small>{subtitle}</small></span></a>
    <span className="mode"><span className="status-dot" />{source}</span>
  </div></header>;
}
