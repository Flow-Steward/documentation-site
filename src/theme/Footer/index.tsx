import React, {type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {useThemeConfig} from '@docusaurus/theme-common';
import styles from './styles.module.css';
type FooterItem = {label?: string; to?: string; href?: string};

export default function Footer(): ReactNode {
  const {footer} = useThemeConfig();
  const groups = (footer?.links ?? []) as Array<{items?: FooterItem[]}>;
  return <footer className={styles.footer}>
    <div className={styles.inner}><div className={styles.main}>
      <div className={styles.brand}><Link to="https://flowsteward.org/" target="_self" aria-label="Flow Steward home"><img src={useBaseUrl('/img/flow-steward-logo.svg')} width="175" height="28" alt="Flow Steward" /></Link><p>Agent-built.<br />Human-approved.</p></div>
      <div className={styles.columns}>
        <nav aria-label="Product"><h2>Product</h2>{[['Quick start','/docs/user/getting-started'],['Docs','/docs/intro'],['Workflow Library','https://flowsteward.org/workflows/'],['Extension Registry','https://flowsteward.org/extensions/'],['MCP servers','https://flowsteward.org/mcp/']].map(([label,to])=><Link key={to} to={to} target="_self">{label}</Link>)}</nav>
        <nav aria-label="Documentation"><h2>Documentation</h2>{groups.slice(0,2).flatMap(group=>group.items ?? []).map((item,i)=><Link key={i} to={item.to || item.href || '#'}>{item.label}</Link>)}</nav>
        <nav aria-label="Resources"><h2>Resources</h2>{groups.slice(2).flatMap(group=>group.items ?? []).map((item,i)=><Link key={i} to={item.to || item.href || '#'}>{item.label}</Link>)}<a href="https://github.com/Flow-Steward/flow-steward-app">GitHub</a>
          <a className={styles.business} href="https://flowsteward.com/?utm_source=flowsteward.org&amp;utm_medium=referral&amp;utm_content=footer">Flow Steward for <span className={styles.businessLastWord}>business<svg className={styles.businessArrow} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg></span></a>
        </nav>
        <nav aria-label="Legal"><h2>Legal</h2>{[
          ['Privacy Policy','https://flowsteward.org/privacy-policy/'],
          ['Cookie Policy','https://flowsteward.org/cookie-policy/'],
          ['Terms and Conditions','https://flowsteward.org/terms-and-conditions/'],
        ].map(([label,href])=><a key={href} href={href}>{label}</a>)}</nav>
      </div>
    </div><div className={styles.bottom}><span>© {new Date().getFullYear()} Flow Steward contributors · License: <a href="https://github.com/Flow-Steward/flow-steward-app/blob/main/LICENSE">Apache-2.0</a></span><span><img src={useBaseUrl('/img/eu-flag.svg')} alt="European Union flag" width="16" height="12" /> Built in Lithuania, EU</span></div></div>
  </footer>;
}
