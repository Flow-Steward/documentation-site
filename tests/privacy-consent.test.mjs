import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../static/privacy/consent.js',import.meta.url),'utf8');
const bootstrap=await readFile(new URL('../static/privacy/docs.js',import.meta.url),'utf8');
let docsConfig;
vm.runInNewContext(bootstrap.replace(/^import .*\n/,''),{initConsent:config=>{docsConfig=config;return Promise.resolve();},console});
async function fixture() {
 let accepted=false,options,reloads=0;
 const scripts=[],forms=[{setAttribute(name,value){this[name]=value;}}];
 const location={hostname:'docs.flowsteward.org',href:'https://docs.flowsteward.org/docs/intro?private=value',reload(){reloads++;}};
 const document={cookie:'',referrer:'',visibilityState:'visible',head:{append(node){scripts.push(node);}},createElement(){return {};},querySelectorAll(){return forms;},addEventListener(){}};
 const window={location,setInterval(){},addEventListener(){}};
 const CookieConsent={run:async config=>{options=config;await config.onConsent();},acceptedCategory:()=>accepted,showPreferences(){}};
 const code=source.replace(/^import .*\n/,'').replace('export function initConsent','function initConsent');
 const context=vm.createContext({window,document,location,URL,console,CookieConsent,config:docsConfig,requestAnimationFrame:cb=>cb(),setTimeout(){}});
 await vm.runInContext(code+'\ninitConsent(config)',context);
 return {scripts,forms,window,get reloads(){return reloads;},get options(){return options;},async choose(value){accepted=value;await options.onChange();}};
}
test('Docs fresh visit and rejection load no analytics scripts',async()=>{
 const f=await fixture();await f.choose(false);assert.equal(f.scripts.length,0);
});
test('Docs acceptance loads the configured GA and Clarity once and masks forms',async()=>{
 const f=await fixture();await f.choose(true);await f.choose(true);
 assert.deepEqual(f.scripts.map(s=>s.src),['https://www.googletagmanager.com/gtag/js?id='+docsConfig.measurementId,'https://www.clarity.ms/tag/'+docsConfig.clarityId]);
 assert.equal(f.forms[0]['data-clarity-mask'],'true');
 assert.ok(f.window.clarity.q.some(args=>args[0]==='consentv2'&&args[1].ad_Storage==='denied'&&args[1].analytics_Storage==='granted'));
});
test('Docs withdrawal stops both trackers and reloads the page',async()=>{
 const f=await fixture();await f.choose(true);await f.choose(false);
 assert.equal(f.window['ga-disable-'+docsConfig.measurementId],true);assert.equal(f.reloads,1);
 assert.ok(f.window.clarity.q.some(args=>args[0]==='consentv2'&&args[1].analytics_Storage==='denied'));
});
test('Docs retains the existing shared consent and includes the public policy controls',async()=>{
 const f=await fixture();assert.equal(f.options.cookie.domain,'flowsteward.org');assert.equal(f.options.revision,2);
 assert.equal(f.options.categories.analytics.enabled,false);
 assert.ok(f.options.categories.analytics.autoClear.cookies.some(c=>String(c.name).includes('_cl')));
 assert.equal(docsConfig.policyLinks.length,3);assert.ok(docsConfig.policyLinks.every(p=>p.url.startsWith('https://flowsteward.org/')));
});
test('SPA routes mask new forms and load the privacy bootstrap only once',async()=>{
 const source=await readFile(new URL('../src/privacy/client.js',import.meta.url),'utf8');
 const scripts=[],form={setAttribute(name,value){this[name]=value;}};
 const document={querySelectorAll:()=>[form],getElementById:id=>scripts.find(s=>s.id===id),createElement:()=>({}),head:{append:s=>scripts.push(s)}};
 const context=vm.createContext({document,ExecutionEnvironment:{canUseDOM:true}});
 vm.runInContext(source.replace(/^import .*\n/,'').replace('export function onRouteDidUpdate','function onRouteDidUpdate')+'\nonRouteDidUpdate();onRouteDidUpdate();',context);
 assert.equal(scripts.length,1);assert.equal(form['data-clarity-mask'],'true');assert.equal(scripts[0].src,'/privacy/docs.js?v=1.2.1');
});
