import { formatHijri } from './hijri.js';
import { calculatePrayerSchedule } from './prayer.js';
import { RAMADAN_TASKS } from './constants.js';
import { db, ui } from './store.js';
import { dateDiff, dateFromKey, keyOf, keyPlus } from './util/date.js';
import { esc } from './util/html.js';

    export function dayRecord(k=ui.selectedDate){return db.days[k] ||= {prayers:Array(5).fill(false),tasks:{},pages:0,sadaqah:0,water:[false,false,false,false,false,false,false,false],fast:false,mood:0,note:'',dua:''}}
    export function phaseInfo(){const n=keyOf(new Date()),delta=dateDiff(db.settings.ramadanStart,n);if(delta<0)return{key:'prep',label:'Persiapan • Sya’ban',title:'Siapkan ruang untuk Ramadhan.',detail:`${-delta} hari menuju perkiraan awal Ramadhan`,day:0};if(delta<10)return{key:'ramadan',label:'Ramadhan • Rahmat',title:'Bangun kebiasaan yang bertahan.',detail:`Hari ${delta+1} Ramadhan`,day:delta+1};if(delta<20)return{key:'ramadan',label:'Ramadhan • Maghfirah',title:'Jaga ritme, beri ruang untuk pulih.',detail:`Hari ${delta+1} Ramadhan`,day:delta+1};if(delta<30)return{key:'last',label:'Ramadhan • 10 malam terakhir',title:'Lapangkan waktu untuk ibadah malam.',detail:`Hari ${delta+1} Ramadhan`,day:delta+1};if(delta<33)return{key:'eid',label:'Syawal • Hari Raya',title:'Rayakan kemenangan dengan syukur.',detail:`Hari ${delta-29} Syawal`,day:delta-29};return{key:'post',label:'Syawal • Istiqamah',title:'Rawat kebiasaan baikmu.',detail:'Perjalanan berlanjut setelah Ramadhan',day:0}}
    export function todayScore(r=dayRecord(keyOf(new Date()))){const total=r.prayers.length+RAMADAN_TASKS.length+1,done=r.prayers.filter(Boolean).length+RAMADAN_TASKS.filter((_,i)=>r.tasks[i]).length+(r.pages>0?1:0);return Math.round(done/total*100)}
    export function streak(){let date=new Date(),count=0;if(!db.days[keyOf(date)]||todayScore(db.days[keyOf(date)])===0)date.setDate(date.getDate()-1);while(db.days[keyOf(date)]&&todayScore(db.days[keyOf(date)])>0){count++;date.setDate(date.getDate()-1)}return count}
    export function greetingNow(){const h=new Date().getHours();return ['Assalamu’alaikum',h<11?'🌤️':h<15?'☀️':h<18?'⛅':'🌙']}
    export function lastDays(n){return Array.from({length:n},(_,i)=>db.days[keyPlus(keyOf(new Date()),i-(n-1))]||null)}
    export function prayerSchedule(key=keyOf(new Date())){const {latitude,longitude,prayerMethod,madhab,imsakOffset,prayerAdjust,timezone}=db.settings;if(latitude==null||longitude==null)return null;try{return calculatePrayerSchedule({latitude,longitude,date:dateFromKey(key),method:prayerMethod,madhab,imsakOffset,adjustments:prayerAdjust,timeZone:timezone||Intl.DateTimeFormat().resolvedOptions().timeZone})}catch{return null}}
    export function monthProgress(){const start=db.settings.ramadanStart;let n=0,all=0;for(let i=0;i<30;i++){const k=keyPlus(start,i);if(k>keyOf(new Date()))break;all++;if(db.days[k]&&(todayScore(db.days[k])>0||db.days[k].note))n++}return all?Math.round(n/all*100):0}
    export function hijriLabel(){const text=formatHijri(keyOf(new Date()),db.settings.hijriOffset);return text?`<span class="hijri">${esc(text)}</span>`:''}
    export function nextEvent(){const s=prayerSchedule();if(!s)return null;const now=Date.now();let e=Object.entries(s.epoch).find(([,t])=>t>now);if(!e){const t=prayerSchedule(keyPlus(keyOf(new Date()),1));e=t&&Object.entries(t.epoch)[0]}return e?{name:e[0],at:e[1]}:null}
    export function fmtCountdown(ms){const s=Math.max(0,Math.floor(ms/1000));return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(v=>String(v).padStart(2,'0')).join(':')}
