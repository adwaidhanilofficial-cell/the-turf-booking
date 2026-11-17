import { customerPage } from './customer-page.js';
import { accountPage } from './account-page.js';
import { operationShell } from './operations-ui.js';
import { adminUrl } from './navigation.js';
import { setAccess } from './context.js';
import { managementPreviewSource } from './management-preview-source.js';
export async function previewManagement(page,id){
  if(['venue','pricing','maintenance','staff','reviews','policies','support','faqs','settings'].includes(page)){
    const source=managementPreviewSource();setAccess({profile:source.profile,permissions:[],preview:true});
    if(['faqs','settings'].includes(page)){const settings=await import('./settings-pages.js');return page==='faqs'?settings.faqsPage(source):settings.settingsPage(source);}
    const {management}=await import('./management.js');return management(page,{source});
  }
  if(page==='exports') return operationShell('Export Data','<section class="op-panel"><h2>Export your business records</h2><p>CSV, Excel and PDF exports use authorized records and private storage. Sign in to generate an actual export.</p><a class="a-btn primary" href="/admin/exports">Open signed-in exports</a></section>',{preview:true,page:'more'});
  if(page==='customers')return customerPage(id,{preview:true});
  if(page==='account')return accountPage({preview:true});
  if(page==='notifications')return operationShell('Notifications',`<section class="op-panel"><p>Sample operational notifications</p><a class="op-payment" style="display:block" href="${adminUrl('bookings/sample-0',true)}">Next booking: Rohan Sharma →</a><a class="op-payment" style="display:block" href="${adminUrl('payments?filter=verification',true)}">Review reported payments →</a><p class="op-note">Live notification read states require a signed-in account.</p></section>`,{preview:true,page:'more'});
  operationShell(page==='scanner'?'Scanner':'Security',`<section class="op-panel"><h2>Sign in to use ${page==='scanner'?'secure check-in':'account security'}</h2><p>The design preview has no authenticated session. Live QR validation, camera check-in and password/MFA changes require an authorized account.</p><a class="a-btn primary" href="/admin/${page}">Open signed-in page</a></section>`,{preview:true,page:'more'});
}
