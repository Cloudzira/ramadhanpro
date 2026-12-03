// Helper tanggal murni (tanpa DOM, tanpa state). Kunci tanggal berbentuk 'YYYY-MM-DD'.
export function keyOf(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
export function dateFromKey(key){const [year,month,day]=key.split('-').map(Number);return new Date(year,month-1,day,12)}
export function keyPlus(k,n){const d=new Date(`${k}T12:00:00`);d.setDate(d.getDate()+n);return keyOf(d)}
export function dateDiff(a,b){const x=new Date(`${a}T12:00:00`),y=new Date(`${b}T12:00:00`);return Math.round((y-x)/86400000)}
export function fmtDMY(x){const d=x instanceof Date?x:typeof x==='number'?new Date(x):dateFromKey(x);return `${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`}
export function parseDMY(t){const m=String(t).trim().match(/^(\d{1,2})[\/.\-\s]?(\d{1,2})[\/.\-\s]?(\d{2}|\d{4})$/);if(!m)return null;const d=+m[1],mo=+m[2];let y=+m[3];if(y<100)y+=2000;const dt=new Date(y,mo-1,d,12);return dt.getFullYear()===y&&dt.getMonth()===mo-1&&dt.getDate()===d?keyOf(dt):null}
