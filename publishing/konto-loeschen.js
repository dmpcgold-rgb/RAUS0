(() => {
 'use strict';
 const cfg = window.RAUSO_DELETION || {};
 const form=document.getElementById('request'), status=document.getElementById('status');
 let endpoint;
 try {
  endpoint=new URL(cfg.supabaseUrl);
  if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password||!/^[-a-z0-9]+\.supabase\.co$/.test(endpoint.hostname)||endpoint.pathname!=='/'||endpoint.search||endpoint.hash)throw Error();
  if(!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(cfg.publishableKey||''))throw Error();
  if(!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(cfg.supportEmail||''))throw Error();
 } catch {
  status.textContent='Der Online-Löschdienst ist noch nicht eingerichtet. Es wurden keine Daten gesendet.';
  return;
 }
 document.getElementById('support').href='mailto:'+cfg.supportEmail;
 document.getElementById('help').hidden=false;
 form.hidden=false;
 status.textContent='Melde dich mit deinem RAUSO-Konto an, um den Antrag zu bestätigen.';
 async function post(path,body,token){
  return fetch(new URL(path,endpoint),{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
   headers:{'Content-Type':'application/json',apikey:cfg.publishableKey,...(token?{Authorization:'Bearer '+token}:{})},
   body:JSON.stringify(body)});
 }
 form.onsubmit=async e=>{
  e.preventDefault();
  const button=form.querySelector('button');
  if(button.disabled||!form.checkValidity())return;
  button.disabled=true;
  const password=form.elements.password.value;
  form.elements.password.value='';
  let session;
  status.textContent='Antrag wird geprüft …';
  try {
   const login=await post('/auth/v1/token?grant_type=password',{email:form.elements.email.value.trim(),password});
   if(!login.ok){status.textContent='Anmeldung fehlgeschlagen. Prüfe deine Zugangsdaten oder wende dich an den Support.';return}
   session=await login.json();
   if(!session?.access_token||!session?.user?.id)throw Error();
   const sent=await post('/rest/v1/rauso_account_deletion_requests',{user_id:session.user.id},session.access_token);
   if(!sent.ok && !(sent.status===409 && (await sent.json()).code==='23505'))throw Error();
   form.reset();form.hidden=true;
   status.textContent=sent.ok?'Löschantrag gespeichert. Dein Konto ist noch nicht gelöscht.':'Für dein Konto liegt bereits ein Löschantrag vor.';
  } catch {
   status.textContent='Der Eingang des Löschantrags konnte nicht bestätigt werden. Bitte versuche es erneut oder wende dich an den Support.';
  } finally {
   if(session?.access_token)await post('/auth/v1/logout?scope=local',{},session.access_token).catch(()=>{});
   button.disabled=false;
  }
 };
})();
