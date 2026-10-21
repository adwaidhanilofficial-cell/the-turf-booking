import { db, result, imageUrl, upload } from '../services/supabase.js';
import { currentAccess } from './context.js';
import { operationShell, actionForm } from './operations-ui.js';
import { esc, field, message } from './ui.js';
import { adminUrl } from './navigation.js';
export async function accountPage({preview=false}={}){
  const p=preview?{id:'preview-admin',full_name:sessionStorage.getItem('turf.preview-admin-name')||'Admin',role:'admin',email:'Sample account'}:currentAccess.profile;
  const user=preview?null:(await result(db.auth.getUser())).user;
  const app=operationShell('Your Profile',`<section class="op-panel"><div class="op-person"><span class="op-avatar">${esc((p.full_name||'A')[0])}</span><span><strong>${esc(p.full_name||'Administrator')}</strong><small>${esc(p.role)}</small></span></div><dl class="op-data">${[['Registered email',user?.email||'Not available in preview'],['Authorized mobile',user?.phone||p.phone||'Not supplied'],['Account created',user?.created_at?new Date(user.created_at).toLocaleDateString('en-IN'):p.created_at||'Not available'],['Account ID',p.id]].map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><div class="op-actions"><button data-edit>Edit Profile</button><a href="${adminUrl('security',preview)}">Security settings</a></div></section>`,{preview,page:'more'});
  app.querySelector('[data-edit]').onclick=()=>actionForm('Edit Profile',field('Full name','name',p.full_name,'text','required minlength="2" maxlength="100"')+'<p class="op-note">Email, phone and password changes use the verified authentication flow in Security.</p>','Save profile',async v=>{if(preview){sessionStorage.setItem('turf.preview-admin-name',v.name);app.querySelector('.op-person strong').textContent=v.name;}else{await result(db.from('profiles').update({full_name:v.name.trim()}).eq('id',p.id));location.reload();}});
  if(!preview){
    if(p.avatar_url){const url=await imageUrl('avatars',p.avatar_url);if(url)app.querySelector('.op-avatar').innerHTML=`<img src="${esc(url)}" alt="Your profile picture">`;}
    const label=document.createElement('label');label.className='a-field op-note';label.innerHTML='Update profile photo<input type="file" accept="image/jpeg,image/png,image/webp">';app.querySelector('.op-panel').append(label);
    label.querySelector('input').onchange=async e=>{const file=e.target.files[0];if(!file)return;e.target.disabled=true;try{const path=await upload('avatars',file,p.id);await result(db.from('profiles').update({avatar_url:path}).eq('id',p.id));location.reload();}catch(error){message(error.message,true);e.target.disabled=false;}};
  }
}
