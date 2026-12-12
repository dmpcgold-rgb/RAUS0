const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const js=fs.readFileSync('app/src/main/assets/app.js','utf8');
const read=path=>fs.readFileSync(path,'utf8');
const functionCode=(first,next)=>js.slice(js.indexOf(first),js.indexOf(next,js.indexOf(first)+first.length));
const state={user:{id:'a'},blocks:[{blocker_id:'a',blocked_id:'b'},{blocker_id:'former',blocked_id:'c'}],people:[{id:'b'},{id:'c'}]};
const ctx={state,myId:()=>state.user?.id,console};
vm.runInNewContext(functionCode('function rausoIsBlocked','function connection(')+functionCode('function rausoPublicMeetupOnly','const transportMeta='),ctx);
assert.equal(ctx.rausoIsBlocked('b'),true);
assert.equal(ctx.rausoIsBlocked('c'),false);
assert.deepEqual(ctx.availablePeople(),[{id:'c'}]);
assert.equal(ctx.rausoPublicMeetupOnly('public','none'),true);
for(const [visibility,ride] of [['private','none'],['public','offer'],['public','seek'],[null,'none']]){
 assert.equal(ctx.rausoPublicMeetupOnly(visibility,ride),false);
}
assert.ok(!read('app/src/main/assets/index.html').includes('id="createPrivate"'));
assert.match(js,/if\(rausoIsBlocked\(id\)\).*return/);
assert.match(js,/from\('rauso_safety_reports'\)\.insert/);
assert.match(js,/from\('rauso_account_deletion_requests'\)\.insert/);
assert.match(read('app/src/main/java/at/rauso/app/MainActivity.java'),/Intent\.ACTION_DIAL/);
new vm.Script(read('publishing/konto-loeschen.js'));
console.log('RAUSO release safety: public-meetup gate, block state and safety actions verified.');
