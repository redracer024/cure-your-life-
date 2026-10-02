import { archivePersonContext, createPersonContext, deletePersonContext, listPersonContexts, PERSON_CONTEXT_STORAGE_KEY, PERSON_CONTEXT_STORAGE_VERSION, updatePersonContext } from '../src/lib/relationships/personContext';
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';

class MemoryStorage implements StorageLike { values = new Map<string,string>(); getItem(k:string){return this.values.get(k)??null;} setItem(k:string,v:string){this.values.set(k,v);} removeItem(k:string){this.values.delete(k);} }
let failed = 0;
const assert=(condition:unknown,label:string)=>{if(!condition){failed++;console.error(`FAIL ${label}`);}else console.log(`ok ${label}`);};
const storage=new MemoryStorage(); const owner:StorageOwner={kind:'user',userId:'person-test-owner'}; const other:StorageOwner={kind:'user',userId:'person-other-owner'};
const created=createPersonContext(owner,{displayName:'Alex',relationshipType:'partner'},storage);
assert(created.status==='ok'&&created.value.displayName==='Alex','create person');
if(created.status==='ok'){
  assert(created.value.ownerId!==owner.userId,'raw owner id is not in record owner namespace');
  const changed=updatePersonContext(owner,created.value.id,{displayName:'Alex R.',relationshipType:'spouse'},storage);
  assert(changed.status==='ok'&&changed.value.relationshipType==='spouse','update / rename');
  assert(archivePersonContext(owner,created.value.id,storage).status==='ok','archive person');
  assert(listPersonContexts(owner,storage).status==='ok'&&listPersonContexts(owner,storage).value.length===0,'archived people hidden from active list');
  assert(listPersonContexts(owner,storage,true).status==='ok'&&listPersonContexts(owner,storage,true).value.length===1,'archived record retained for audit');
  assert(deletePersonContext(owner,created.value.id,storage).status==='ok','delete person');
}
assert(createPersonContext(owner,{displayName:'',relationshipType:'partner'},storage).status==='invalid-data','empty name rejected');
assert(createPersonContext(owner,{displayName:'Bad',relationshipType:'unknown' as never},storage).status==='invalid-data','invalid relationship type rejected');
const forOwner=createPersonContext(owner,{displayName:'Mine',relationshipType:'friend'},storage);
const forOther=createPersonContext(other,{displayName:'Theirs',relationshipType:'friend'},storage);
assert(forOwner.status==='ok'&&forOther.status==='ok','independent owner records created');
assert(listPersonContexts(owner,storage).status==='ok'&&listPersonContexts(owner,storage).value.every(p=>p.displayName!=='Theirs'),'owner isolation');
assert(listPersonContexts(other,storage).status==='ok'&&listPersonContexts(other,storage).value.some(p=>p.displayName==='Theirs'),'other owner preserved');
const malformedKey=[...storage.values.keys()].find(k=>k.startsWith(`${PERSON_CONTEXT_STORAGE_KEY}:${PERSON_CONTEXT_STORAGE_VERSION}:user:`))!;
storage.setItem(malformedKey,'{bad');
assert(listPersonContexts({kind:'user',userId:'person-test-owner'},storage).status==='invalid-data','malformed storage safe');
assert(failed===0,`${failed} failures`); if(failed) process.exit(1);
