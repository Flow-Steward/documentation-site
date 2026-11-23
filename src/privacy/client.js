import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';

export function onRouteDidUpdate() {
  if (!ExecutionEnvironment.canUseDOM) return;
  document.querySelectorAll('form').forEach(form => form.setAttribute('data-clarity-mask','true'));
  if (document.getElementById('fs-privacy-client')) return;
  const script=document.createElement('script');
  script.id='fs-privacy-client';
  script.type='module';
  script.src='/privacy/docs.js?v=1.2.1';
  document.head.append(script);
}
