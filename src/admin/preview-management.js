import { customerPage } from './customer-page.js';
import { accountPage } from './account-page.js';
import { operationShell } from './operations-ui.js';
import { adminUrl } from './navigation.js';
export async function previewManagement(page,id){
  if(page==='customers')return customerPage(id,{preview:true});
  if(page==='account')return accountPage({preview:true});
  if(page==='notifications')return operationShell('Notifications',`<section class="op-panel"><p>Sample operational notifications</p><a class="op-payment" style="display:block" href="${adminUrl('bookings/sample-0',true)}">Next booking: Rohan Sharma →</a><a class="op-payment" style="display:block" href="${adminUrl('payments?filter=verification',true)}">Review reported payments →</a><p class="op-note">Live notification read states require a signed-in account.</p></section>`,{preview:true,page:'more'});
  operationShell(page==='scanner'?'Scanner':'Security',`<section class="op-panel"><h2>Sign in to use ${page==='scanner'?'secure check-in':'account security'}</h2><p>The design preview has no authenticated session. Live QR validation, camera check-in and password/MFA changes require an authorized account.</p><a class="a-btn primary" href="/admin/${page}">Open signed-in page</a></section>`,{preview:true,page:'more'});
}
