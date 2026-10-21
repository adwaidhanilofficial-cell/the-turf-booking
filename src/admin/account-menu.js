import { modal, esc, enhance, icon, message } from './ui.js';
export function bindAccountMenu(root=document, profile={full_name:'Admin',role:'admin'}, preview=false) {
  root.querySelectorAll('.td-profile,.a-account>a[href="/admin/account"]').forEach(el=>{
    el.setAttribute('aria-label','Admin profile menu');el.setAttribute('aria-haspopup','menu');el.setAttribute('aria-expanded','false');
    el.onclick=event=>{
      event.preventDefault();
      const existing=document.querySelector('.op-profile-menu');
      if(existing){existing.closeMenu?.();return;}
      const menu=document.createElement('div');menu.className='op-profile-menu';menu.setAttribute('role','menu');
      menu.innerHTML=`<strong>${esc(profile.full_name||'Admin')}</strong><small>${esc(profile.role||'')}</small><a role="menuitem" href="/admin/account${preview?'?preview=1':''}">${icon('user-round')}View Profile</a><button role="menuitem" data-logout>${icon('log-out')}Log Out</button>`;
      el.parentElement.append(menu);enhance();el.setAttribute('aria-expanded','true');
      const close=()=>{menu.remove();el.setAttribute('aria-expanded','false');document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',keyboard);};
      const outside=e=>{if(!menu.contains(e.target)&&!el.contains(e.target))close();};
      const keyboard=e=>{if(e.key==='Escape'){close();el.focus();}};
      menu.closeMenu=close;
      document.addEventListener('pointerdown',outside);document.addEventListener('keydown',keyboard);
      menu.querySelector('[data-logout]').onclick=()=>{close();if(preview){modal('Design preview','<p>This sample session contains no signed-in account.</p><a href="/admin/login" class="a-btn">Admin Login</a>');return;}
        modal('Log Out?','<p>Sign out from this device?</p>',async()=>{const {db,result}=await import('../services/supabase.js');await result(db.auth.signOut({scope:'local'}));location.href='/admin/login';});};
      menu.querySelector('a').focus();
    };
  });
  if(!preview)import('../services/supabase.js').then(async({db,result})=>{
    const entries=await result(db.from('notifications').select('id').is('read_at',null));
    const bell=root.querySelector('.td-notifications,.a-account>a[href="/admin/notifications"]');
    if(bell){bell.setAttribute('aria-label',`Notifications, ${entries.length} unread`);bell.classList.toggle('no-unread',!entries.length);}
  }).catch(()=>{});
}
