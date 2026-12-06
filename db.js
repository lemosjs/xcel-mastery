const database = new Promise((resolve,reject) => {
  const req=indexedDB.open('xcel-mastery',1);
  req.onupgradeneeded=()=>{req.result.createObjectStore('questions',{keyPath:'id'});req.result.createObjectStore('events',{keyPath:'id'});};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
});
export async function transaction(stores, work) {
  const db=await database;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(stores,'readwrite');let result;
    tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error || new Error('Save aborted'));
    work(tx,value=>{result=value;});
  });
}
export async function getAll() {
  const db=await database;
  return new Promise((resolve,reject)=>{const req=db.transaction('questions').objectStore('questions').getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
}
