import { keyOf } from './util/date.js';
import { SCHEMA_VERSION, sanitizeSettings } from './backup.js';

// State bersama aplikasi. `db` adalah satu objek tetap (isinya diganti lewat replaceDb); `ui` memegang state tampilan.
export const KEY='ramadhanpro-v1';
export const defaults={settings:{ramadanStart:'2027-02-08',qadhaOwed:0,qadhaDone:0,qadhaDeadline:'2027-02-07',quranGoal:30,sadaqahGoal:0,zakatFitrah:45000,nisab:85000000,tarawihTarget:30,theme:'muslim',mode:'light',displayName:'Sahabat',city:'',latitude:null,longitude:null,prayerMethod:'kemenag',madhab:'shafi',imsakOffset:10,prayerAdjust:{fajr:0,sunrise:0,dhuhr:0,asr:0,maghrib:0,isha:0},hijriOffset:0,dependents:1,wealth:0,reminders:false,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone},days:{},fasting:{preRamadan:[],syawal:[]},prepDone:[],duas:[],family:[],kajian:[],infaq:[],card:{recipient:'Keluarga dan sahabat',sender:'',message:'Selamat Idulfitri. Mohon maaf lahir dan batin. Semoga Allah menerima amal ibadah kita.'},zakatFitrahPaid:false,habits:{},iktikaf:false,schemaVersion:SCHEMA_VERSION,createdAt:Date.now(),lastBackupAt:0,backupSnoozeUntil:0,updatedAt:0};
export function themeV2(next){try{if(localStorage.getItem('ramadhanpro-theme-v2')!=='1')next.settings.mode='light'}catch{}return next}
export function markThemeV2(){try{localStorage.setItem('ramadhanpro-theme-v2','1')}catch{}}
export function mergeSnapshot(saved){return themeV2({...structuredClone(defaults),...saved,settings:sanitizeSettings(saved?.settings,defaults.settings),days:saved?.days||{},fasting:{...defaults.fasting,...saved?.fasting},kajian:saved?.kajian||[],infaq:saved?.infaq||[],card:{...defaults.card,...saved?.card},schemaVersion:SCHEMA_VERSION})}
export const flags={legacySnapshotPresent:false};
export function load(){try{const raw=localStorage.getItem(KEY);const saved=JSON.parse(raw||'null');flags.legacySnapshotPresent=saved!==null&&typeof saved==='object';return mergeSnapshot(saved||{})}catch{return structuredClone(defaults)}}
export const db=load();
export function replaceDb(next){for(const k of Object.keys(db))delete db[k];Object.assign(db,next);return db}
export const ui={view:'home',selectedDate:keyOf(new Date()),calMonth:null,imsakRange:'month',compassOn:false,compassHeading:null,storageInfo:{persisted:null,usage:null,quota:null}};
