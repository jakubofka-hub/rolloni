/* Four branded social links. The configured URL is the only click destination. */
(function(root){
 'use strict';
 const icons={
 instagram:'<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.6" r="1.25" fill="currentColor"/>',
 facebook:'<path fill="currentColor" d="M14 21v-8h2.7l.4-3.1H14v-2c0-.9.3-1.6 1.6-1.6h1.7V3.5c-.3 0-1.4-.2-2.6-.2-2.6 0-4.4 1.6-4.4 4.5v2.1H7.4V13h2.9v8z"/>',
 youtube:'<rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor"/><path d="m10 8.5 6 3.5-6 3.5z" fill="var(--social-icon-cutout,#fff)"/>',
 telegram:'<path fill="currentColor" d="M21.5 3.6 2.8 10.8c-1.1.4-1.1 1.1-.2 1.4l4.8 1.5 1.8 5.5c.2.7.1.9.8.9.5 0 .8-.2 1-.5l2.4-2.3 5.1 3.8c.9.5 1.5.2 1.7-.9l3-14.8c.3-1.3-.5-2-1.7-1.8ZM8.1 13.3l11-6.9c.5-.3 1-.1.6.2l-9.1 8.2-.4 3.7z"/>'
 };
 const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+(icons[id]||'')+'</svg>';
 function render(settings){
   const C=root.RolloniContent,rows=C.socialLinks(settings).filter(x=>x.enabled);
   for(const nav of [document.getElementById('socialScrollLinks'),document.getElementById('socialFooter')]){
     if(!nav)continue;nav.replaceChildren();nav.hidden=!rows.length;
     for(const row of rows){
       const url=C.socialUrl(row.id,row.url),label=C.socialNetworks[row.id].label,el=document.createElement(url?'a':'span');
       el.className='social-link';el.setAttribute('aria-label',label);el.title=label;el.innerHTML=icon(row.id);el.setAttribute('data-no-translate','');
       if(url){el.href=url;el.target='_blank';el.rel='noopener noreferrer'}
       else{el.setAttribute('role','link');el.setAttribute('aria-disabled','true');el.title=label+' — '+(root.RolloniI18n?.t('Link nie został ustawiony')||'Link nie został ustawiony')}
       nav.append(el);
     }
   }
 }
 root.RolloniSocial={icon,render};
})(window);
