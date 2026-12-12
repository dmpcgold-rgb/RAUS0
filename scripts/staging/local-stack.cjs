const assert=require('node:assert/strict');
const key=process.env.RAUSO_STAGE_PUBLIC_KEY;
const service=process.env.RAUSO_TEST_SERVICE_KEY;
const origin='http://127.0.0.1:54321';
const pass='OnlyLocal-Test-42-f9ab';
const nonce=require('node:crypto').randomUUID().slice(0,8);
const allowed=/^\/(auth|rest|storage)\/v1\//;
async function req(path,method,payload,{token,admin=false,expected=[200,201,204],binary=false}={}){
 assert.match(path,allowed);
 const apiKey=admin?service:key;
 const headers={apikey:apiKey,'Content-Type':binary?'image/png':'application/json','Prefer':'return=minimal'};
 if(token)headers.Authorization='Bearer '+token;
 // Legacy local service-role tokens are JWTs, secret API keys are not.
 if(admin&&service.split('.').length===3)headers.Authorization='Bearer '+service;
 const r=await fetch(origin+path,{method,headers,redirect:'error',signal:AbortSignal.timeout(15000),body:payload===undefined?undefined:binary?payload:JSON.stringify(payload)});
 assert.ok(expected.includes(r.status),method+' '+path+' returned '+r.status);
 if((r.headers.get('content-type')||'').includes('application/json'))return r.json();
 return Buffer.from(await r.arrayBuffer());
}
async function run(){
 assert.ok(key&&service,'Local Supabase credentials must be provided.');
 const make=async tag=>{
  const email=tag+'-'+nonce+'@rauso-test.example.com';
  const user=await req('/auth/v1/admin/users','POST',{email,password:pass,email_confirm:true},{admin:true});
  const login=()=>req('/auth/v1/token?grant_type=password','POST',{email,password:pass});
  const {access_token:token}=await login();
  await req('/rest/v1/rauso_profiles','POST',{id:user.id},{token});
  return {id:user.id,token,login};
 };
 const a=await make('dean-synthetic-a');
 const b=await make('dean-synthetic-b');
 const c=await make('dean-synthetic-c');
 const a2=await a.login();
 assert.notEqual(a2.access_token,a.token);
 const path='/storage/v1/object/profile-photos/'+a.id+'/test.png';
 const access=path.replace('/object/','/object/authenticated/');
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jA1sAAAAASUVORK5CYII=','base64');
 await req(path,'POST',png,{token:a.token,binary:true});
 assert.deepEqual(await req(access,'GET',undefined,{token:a2.access_token}),png);
 await req(access,'GET',undefined,{token:b.token,expected:[400,403,404]});
 const direct=(s,t,expected)=>req('/rest/v1/rauso_messages','POST',{sender_id:s.id,recipient_id:t.id},{token:s.token,expected});
 await direct(a,b);
 await req('/rest/v1/rauso_blocks','POST',{blocked_id:a.id},{token:b.token});
 await direct(a,b,[403]);
 await direct(b,a,[403]);
 await direct(c,a);
 const report={target_id:a.id,kind:'profile',reason:'Isolierter Prüffall einer Meldung'};
 await req('/rest/v1/rauso_safety_reports','POST',report,{token:b.token});
 await req('/rest/v1/rauso_safety_reports?select=id','GET',undefined,{token:b.token,expected:[403]});
 await req('/rest/v1/rauso_account_deletion_requests','POST',{user_id:a.id},{token:b.token,expected:[403]});
 await req('/rest/v1/rauso_account_deletion_requests','POST',{user_id:a.id},{token:a.token});
 await req('/rest/v1/rauso_account_deletion_requests','POST',{user_id:a.id},{token:a2.access_token,expected:[409]});
 await req('/auth/v1/user','GET',undefined,{token:a.token}); // A request alone is deliberately not actual deletion.
 console.log('RAUSO: isolated Auth, two sessions, Storage access, bilateral blocking, report isolation and deletion intake passed.');
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});
