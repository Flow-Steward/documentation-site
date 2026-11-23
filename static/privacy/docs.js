import {initConsent} from './consent.js?v=1.2.1';
// Same analytics projects and shared consent choice as the main website.
initConsent({"domain":"flowsteward.org","measurementId":"G-F7JFTT4K8M","clarityId":"zh2k3myyzk","policyLinks":[{"label":"Privacy Policy","url":"https://flowsteward.org/privacy-policy/"},{"label":"Cookie Policy","url":"https://flowsteward.org/cookie-policy/"},{"label":"Terms and Conditions","url":"https://flowsteward.org/terms-and-conditions/"}]}).catch(error => console.error('Privacy controls could not initialize',error));
