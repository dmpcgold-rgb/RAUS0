// A throwaway Supabase project's public key, never a service-role key.
const {mkdirSync,writeFileSync}=require('node:fs');
const key=(process.env.RAUSO_STAGE_PUBLIC_KEY||'').trim();
let isPublic=/^sb_publishable_[A-Za-z0-9_-]{20,300}$/.test(key);
if(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key)){
 try{
  const c=JSON.parse(Buffer.from(key.split('.')[1],'base64url'));
  isPublic=c.role==='anon' && c.iss==='supabase-demo';
 }catch{}
}
if(!isPublic)throw new Error('Provide only a local Supabase publishable key or the demo anon key.');
const local={stage:true,supabaseUrl:'http://127.0.0.1:54321',supabasePublishableKey:key};
const dir='app/src/staging/assets';
mkdirSync(dir,{recursive:true});
writeFileSync(dir+'/config.js','window.ERLEBEN_CONFIG = Object.freeze('+JSON.stringify(local)+');\n');
