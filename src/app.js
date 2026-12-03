import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/sora/latin-400.css';
import '@fontsource/sora/latin-500.css';
import '@fontsource/sora/latin-600.css';
import '@fontsource/sora/latin-700.css';
import '@fontsource/sora/latin-800.css';
import { keyOf, dateFromKey, keyPlus, fmtDMY, parseDMY } from './util/date.js';
import { esc } from './util/html.js';
import { readSnapshot, saveSnapshot, requestPersistence, storageStatus } from './storage.js';
import { MAX_BACKUP_BYTES, BACKUP_SNOOZE_DAYS, validateBackup, pickNewer } from './backup.js';
import { patchHTML } from './dom-patch.js';
import { CITIES } from './data/cities.js';
import { DOA } from './data/doa.js';
import { buildIndex, attachSearchUI, flash, fold } from './search.js';
import { estimateRamadanStart } from './hijri.js';
import { dueReminders, pruneFired, reminderMessage } from './reminders.js';
import { installMode, installMessage, isIos, isStandalone } from './install.js';
import { watchForUpdates, applyUpdate } from './update.js';
import { KEY, defaults, mergeSnapshot, markThemeV2, db, ui, flags, replaceDb } from './store.js';
import { dayRecord, phaseInfo, prayerSchedule, fmtCountdown } from './domain.js';
import { dateInput, navHTML, mobileNavHTML, footerHTML } from './components.js';
import { startCompass } from './compass.js';
import { imsakiyahICS, updateCompassDOM } from './views/jadwal.js';
import { home } from './views/home.js';
import { daily } from './views/daily.js';
import { calendar } from './views/calendar.js';
import { plan } from './views/plan.js';
import { report } from './views/report.js';
import { settings, backupDate } from './views/settings.js';
import './styles.css';
/* global __APP_VERSION__ */
const APP_VERSION=typeof __APP_VERSION__==='string'?__APP_VERSION__:'dev';
document.querySelectorAll('[data-app-version]').forEach(el=>{el.textContent=APP_VERSION});
    let toastTimer;
    let persistTimer,localChanges=false;
    function persistNow(){let localFailed=false;try{localStorage.setItem(KEY,JSON.stringify(db))}catch{localFailed=true}clearTimeout(persistTimer);const snapshot=structuredClone(db);persistTimer=setTimeout(()=>saveSnapshot(KEY,snapshot).catch(()=>{if(localFailed)notify('Penyimpanan perangkat penuh. Unduh cadangan data.')}),150)}
    function save(){localChanges=true;db.updatedAt=Date.now();persistNow()}
    function refreshStorage(){return storageStatus().then(info=>{ui.storageInfo=info;if(ui.view==='settings')render()})}
    function ensurePersistence(){return requestPersistence().then(refreshStorage)}
    /* IndexedDB = sumber utama; localStorage = cermin untuk tampilan pertama dan cadangan.
       Jika keduanya ada, yang bercap waktu terbaru dipakai (lihat pickNewer di src/backup.js). */
    readSnapshot(KEY).then(record=>{
      const picked=pickNewer(db,flags.legacySnapshotPresent,record?.value);
      if(!localChanges){if(picked.source==='remote')replaceDb(mergeSnapshot(picked.value));persistNow()}
      markThemeV2();render();
    }).catch(()=>{if(!localChanges)persistNow();markThemeV2();render()}).finally(()=>{profileIsReady()?ensurePersistence():refreshStorage()});
    let stopCompass=null;
    function stopCompassNow(){try{stopCompass?.()}catch{}stopCompass=null;ui.compassOn=false;ui.compassHeading=null}
    function render(){if(ui.compassOn&&ui.view!=='calendar')stopCompassNow();syncInstall();const p=phaseInfo(),theme=db.settings.theme==='muslimah'?'muslimah':'muslim',mode=db.settings.mode==='light'?'light':'dark';document.documentElement.dataset.phase=p.key;document.documentElement.dataset.theme=theme;document.documentElement.dataset.mode=mode;const themeMeta=document.querySelector('meta[name="theme-color"]');if(themeMeta)themeMeta.content=mode==='light'?(theme==='muslimah'?'#e7c7ee':'#d3c8f5'):(theme==='muslimah'?'#2a1740':'#1f1840');{const who=db.settings.displayName||'Sahabat';document.getElementById('side-hi').textContent=`Assalamu’alaikum, ${who.split(/\s+/)[0]}! 👋`}const views={home,calendar,daily,plan,report,settings};patchHTML(document.getElementById('side-nav'),navHTML(),'nav');patchHTML(document.getElementById('mobile-nav'),mobileNavHTML(),'nav');patchHTML(document.getElementById('main'),views[ui.view]()+footerHTML(),ui.view);}
    /* Di HP, yang menggulir adalah .shell (bukan halaman), jadi keduanya direset. */
    function scrollToTop(){window.scrollTo(0,0);const sc=document.querySelector('.shell');if(sc)sc.scrollTo({top:0,behavior:'auto'})}
    function notify(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2500)}
    function update(mutator){mutator();save();render()}
    function exportData(){db.lastBackupAt=Date.now();db.backupSnoozeUntil=0;save();const payload={app:'ramadhanpro',exportedAt:new Date().toISOString(),...db};const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));a.download=`ramadhanpro-cadangan-${keyOf(new Date())}.json`;a.click();URL.revokeObjectURL(a.href);notify('Cadangan berhasil diunduh');render()}
    const FIRED_KEY='ramadhanpro-fired-reminders';
    function readFired(){try{return JSON.parse(localStorage.getItem(FIRED_KEY)||'[]')}catch{return[]}}
    async function showSystemNotification(title,body,tag){
      try{
        const registration=await navigator.serviceWorker?.getRegistration?.();
        if(registration?.showNotification){await registration.showNotification(title,{body,tag,icon:'icon-192.png',badge:'icon-192.png'});return true}
        if('Notification'in window&&Notification.permission==='granted'){new Notification(title,{body,tag,icon:'icon-192.png'});return true}
      }catch{}
      return false;
    }
    function checkReminders(){
      if(!db.settings.reminders||!('Notification'in window)||Notification.permission!=='granted')return;
      const schedule=prayerSchedule();
      if(!schedule)return;
      const now=Date.now(),fired=pruneFired(readFired(),now),ramadan=['ramadan','last'].includes(phaseInfo().key);
      const due=dueReminders(schedule.epoch,now,fired,{ramadan});
      if(!due.length)return;
      try{localStorage.setItem(FIRED_KEY,JSON.stringify([...fired,...due.map(item=>item.id)]))}catch{}
      for(const item of due){
        const message=reminderMessage(item.name,{ramadan});
        if(document.visibilityState==='visible')notify(message.title);
        else showSystemNotification(message.title,message.body,item.id);
      }
    }
    setInterval(checkReminders,20000);
    function addFast(kind,date){if(!date)return;if(db.fasting[kind].includes(date)){notify('Tanggal itu sudah tercatat');return}if(kind==='syawal'&&db.fasting.syawal.length>=6){notify('Target enam hari Syawal sudah tercatat');return}db.fasting[kind].push(date);db.fasting[kind].sort();save();render();notify('Tanggal puasa dicatat')}
    function locatePrayer(){if(!navigator.geolocation){notify('Browser ini tidak menyediakan akses lokasi');return}notify('Meminta izin lokasi…');navigator.geolocation.getCurrentPosition(position=>{db.settings.latitude=Number(position.coords.latitude.toFixed(6));db.settings.longitude=Number(position.coords.longitude.toFixed(6));save();render();notify('Lokasi tersimpan di perangkat')},()=>notify('Izin lokasi tidak diberikan. Masukkan koordinat secara manual.'))}
    /* ==================================================================
       EVENT ROUTER — satu pintu untuk semua interaksi (klik, ubah, input).
       Fitur baru cukup menambah satu entri di CLICK_ACTIONS, tanpa
       listener baru dan tanpa stopImmediatePropagation.
       ================================================================== */
    const CLICK_ACTIONS={
      prayer(t){const i=Number(t.dataset.value);update(()=>{const r=dayRecord();r.prayers[i]=!r.prayers[i]})},
      water(t){const i=Number(t.dataset.value);update(()=>{const r=dayRecord();r.water[i]=!r.water[i]})},
      'pages-step'(t){update(()=>{const r=dayRecord();r.pages=Math.max(0,(Number(r.pages)||0)+Number(t.dataset.value))})},
      'fast-date'(){addFast('preRamadan',document.querySelector('[data-action="fast-date"]').value)},
      'fast-remove'(t){update(()=>db.fasting[t.dataset.kind]=db.fasting[t.dataset.kind].filter(d=>d!==t.dataset.date))},
      prep(t){update(()=>{const i=Number(t.dataset.value);db.prepDone=db.prepDone.includes(i)?db.prepDone.filter(v=>v!==i):[...db.prepDone,i]})},
      iktikaf(){update(()=>db.iktikaf=!db.iktikaf)},
      night(t){update(()=>{db.iktikafDays||=[];const n=Number(t.dataset.value);db.iktikafDays=db.iktikafDays.includes(n)?db.iktikafDays.filter(d=>d!==n):[...db.iktikafDays,n]})},
      'dua-add'(){const value=document.getElementById('dua-input').value.trim();if(value)update(()=>db.duas.push(value));else notify('Tulis doa terlebih dahulu')},
      'dua-delete'(t){update(()=>db.duas.splice(Number(t.dataset.value),1))},
      'family-add'(){const name=document.getElementById('family-input').value.trim();if(name)update(()=>db.family.push({name,done:false}));else notify('Tulis nama terlebih dahulu')},
      'family-delete'(t){update(()=>db.family.splice(Number(t.dataset.value),1))},
      'calendar-month'(el){const [y,m]=ui.calMonth.split('-').map(Number);ui.calMonth=keyOf(new Date(y,m-1+Number(el.dataset.delta),1,12)).slice(0,7);render()},
      'calendar-today'(){ui.selectedDate=keyOf(new Date());ui.calMonth=ui.selectedDate.slice(0,7);render()},
      async 'copy-greeting'(){const name=document.getElementById('greet-name').value.trim(),text=`${name?`Untuk ${name}, `:''}Selamat Idulfitri. Mohon maaf lahir dan batin. Semoga Allah menerima amal ibadah kita.`;try{await navigator.clipboard.writeText(text);notify('Ucapan disalin')}catch{notify(text)}},
      takbir(){const text='Allahu akbar, Allahu akbar, la ilaha illallah, wallahu akbar. Allahu akbar wa lillahil hamd.';if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(text))}else notify('Pembaca suara tidak tersedia')},
      gentle(){notify('Pilih satu amal kecil, tarik napas, dan beri tubuh waktu untuk beristirahat.')},
      'export'(){exportData()},
      'import'(){document.getElementById('import-file').click()},
      'reset'(){if(confirm('Hapus seluruh catatan RamadhanPro dari perangkat ini? Tindakan ini tidak dapat dibatalkan.')){localStorage.removeItem(KEY);replaceDb(structuredClone(defaults));save();render();notify('Data dihapus')}},
      async install(){
        const mode=currentInstallMode();
        if(mode!=='prompt'){notify(installMessage(mode));return}
        const event=installEvent;
        installEvent=null;syncInstall();
        try{
          await event.prompt();
          const choice=await event.userChoice;
          notify(choice?.outcome==='accepted'?'Memasang RamadhanPro…':'Pemasangan dibatalkan. Kamu bisa memasangnya kapan saja.');
        }catch{notify('Pemasangan gagal. Coba lagi sebentar lagi.')}
      },
      'imsak-range'(t){ui.imsakRange=t.dataset.value==='ramadan'?'ramadan':'month';render()},
      'imsak-print'(){const root=document.documentElement;root.dataset.print='imsak';const done=()=>{delete root.dataset.print;window.removeEventListener('afterprint',done)};window.addEventListener('afterprint',done);setTimeout(()=>window.print(),60)},
      'imsak-ics'(){const {text,count,filename}=imsakiyahICS();if(!count){notify('Atur lokasi lebih dulu agar jadwal bisa dihitung');return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));a.download=filename;a.click();URL.revokeObjectURL(a.href);notify(`${count} pengingat diunduh. Buka berkasnya di aplikasi Kalender.`)},
      async 'compass-toggle'(){
        if(ui.compassOn){stopCompassNow();render();return}
        try{stopCompass=await startCompass(h=>{ui.compassHeading=h;updateCompassDOM()});ui.compassOn=true;render();notify('Kompas aktif. Pegang ponsel mendatar.')}
        catch(err){notify(err?.message||'Kompas tidak tersedia di perangkat ini')}
      },
      async 'reminders-toggle'(){
        if(db.settings.reminders){update(()=>db.settings.reminders=false);notify('Pengingat dimatikan');return}
        if(!('Notification'in window)){notify('Browser ini tidak mendukung notifikasi');return}
        if(!prayerSchedule()){notify('Atur lokasi lebih dulu agar jadwal bisa dihitung');return}
        const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
        if(permission==='granted'){update(()=>db.settings.reminders=true);notify('Pengingat aktif selama aplikasi terbuka')}
        else{notify('Izin notifikasi tidak diberikan');render()}
      },
      async 'notify-test'(){
        if(!('Notification'in window)){notify('Browser ini tidak mendukung notifikasi');return}
        const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
        if(permission!=='granted'){notify('Izin notifikasi tidak diberikan');render();return}
        const shown=await showSystemNotification('RamadhanPro','Notifikasi uji berhasil.','rp-test');
        notify(shown?'Notifikasi uji dikirim':'Notifikasi tidak dapat ditampilkan');render();
      },
      'estimate-ramadan'(){
        const estimate=estimateRamadanStart(keyOf(new Date()),db.settings.hijriOffset||0);
        if(!estimate){notify('Perkiraan tidak tersedia di browser ini');return}
        update(()=>db.settings.ramadanStart=estimate);
        notify(`Awal Ramadhan diisi ${backupDate(dateFromKey(estimate).getTime(),true)} (perkiraan). Perbarui setelah sidang isbat.`);
      },
      'tarawih-night'(t){const date=keyPlus(db.settings.ramadanStart,Number(t.dataset.value)-1);update(()=>{const record=dayRecord(date);record.tasks[2]=!record.tasks[2]})},
      'kajian-add'(){const title=document.getElementById('kajian-title').value.trim(),date=document.getElementById('kajian-date').value,note=document.getElementById('kajian-note').value.trim();if(!title||!note){notify('Isi judul dan ringkasan kajian terlebih dahulu');return}update(()=>db.kajian.push({id:`k-${Date.now().toString(36)}`,title,date:date||keyOf(new Date()),note}))},
      'kajian-delete'(t){update(()=>db.kajian=db.kajian.filter(item=>item.id!==t.dataset.value))},
      'infaq-add'(){const amount=Number(document.getElementById('infaq-amount').value),date=document.getElementById('infaq-date').value,purpose=document.getElementById('infaq-purpose').value.trim();if(!Number.isFinite(amount)||amount<=0){notify('Masukkan nominal infaq yang valid');return}update(()=>db.infaq.push({id:`i-${Date.now().toString(36)}`,amount,date:date||keyOf(new Date()),purpose}))},
      'infaq-delete'(t){update(()=>db.infaq=db.infaq.filter(item=>item.id!==t.dataset.value))},
      'backup-snooze'(){update(()=>db.backupSnoozeUntil=Date.now()+BACKUP_SNOOZE_DAYS*86400000)},
      async persist(){const ok=await requestPersistence();notify(ok?'Penyimpanan kini dilindungi':'Browser belum memberi izin. Pasang aplikasi ke layar utama lalu coba lagi.');refreshStorage()},
      'download-card'(){downloadCard()},
    };

    /* Aksi yang boleh dipicu oleh elemen apa pun (bukan hanya <button>) */
    const PRAYER_CLICK_SELECTOR='[data-action="calendar-select"],[data-action="calendar-open"],[data-action="locate-prayer"],[data-action="calculate-prayer"]';
    function handlePrayerClick(el){
      const a=el.dataset.action;
      if(a==='calendar-select'){ui.selectedDate=el.dataset.date;render()}
      else if(a==='calendar-open'){ui.selectedDate=el.dataset.date;ui.view='daily';render()}
      else if(a==='locate-prayer')locatePrayer();
      else if(a==='calculate-prayer'){const result=prayerSchedule();if(result)notify(`Jadwal dihitung dengan ${result.method}`);else notify('Lengkapi koordinat dan zona waktu yang valid.');render()}
    }

    async function handleButtonClick(e){
      const button=e.target.closest('button');
      if(!button)return;
      if(button.dataset.view){ui.view=button.dataset.view;if(ui.view==='calendar')ui.calMonth=null;render();scrollToTop();return}
      const handler=CLICK_ACTIONS[button.dataset.action];
      if(handler)await handler(button,e);
    }

    function handleDialogClick(e){
      const target=e.target;
      const close=target.closest('[data-close-dialog]');
      if(close){close.closest('dialog')?.close();return}
      const trigger=target.closest('[data-dialog]');
      if(trigger)document.getElementById(trigger.dataset.dialog)?.showModal();
      const tab=target.closest('[data-tab]');
      if(tab){
        const dialog=tab.closest('dialog');
        dialog.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b===tab));
        dialog.querySelectorAll('[data-pane]').forEach(x=>x.hidden=x.dataset.pane!==tab.dataset.tab);
        return;
      }
      if(target.matches('dialog.help-dialog,dialog.app-dialog'))target.close();
    }

    async function onClick(e){
      const choice=e.target.closest('[data-theme-choice],[data-mode-choice]');
      if(choice){
        if(choice.dataset.themeChoice)db.settings.theme=choice.dataset.themeChoice;
        if(choice.dataset.modeChoice)db.settings.mode=choice.dataset.modeChoice;
        save();render();return;
      }
      const prayerEl=e.target.closest(PRAYER_CLICK_SELECTOR);
      if(prayerEl){handlePrayerClick(prayerEl);return}
      await handleButtonClick(e);
      handleDialogClick(e);
    }

    const BACKUP_ERRORS={too_big:'Berkas terlalu besar untuk cadangan RamadhanPro.',not_json:'Berkas bukan JSON yang valid.',not_backup:'Berkas ini bukan cadangan RamadhanPro.',newer:'Cadangan dibuat oleh versi RamadhanPro yang lebih baru. Perbarui aplikasi lebih dulu.'};
    function importBackup(input){
      const file=input.files[0];
      if(!file)return;
      if(file.size>MAX_BACKUP_BYTES){notify(BACKUP_ERRORS.too_big);input.value='';return}
      const reader=new FileReader();
      reader.onload=()=>{
        const result=validateBackup(String(reader.result),defaults);
        if(!result.ok)notify(BACKUP_ERRORS[result.reason]||'File cadangan tidak valid');
        else{
          const sum=result.summary,when=result.exportedAt?` (diunduh ${backupDate(result.exportedAt,true)})`:'',skipped=result.dropped?`\n${result.dropped} entri yang tidak valid akan diabaikan.`:'';
          if(confirm(`Pulihkan cadangan${when}?\n\nIsi: ${sum.activeDays} hari tercatat, ${sum.infaq} infaq, ${sum.kajian} catatan kajian, ${sum.duas} doa.${skipped}\n\nData saat ini di perangkat akan diganti.`)){replaceDb(mergeSnapshot(result.data));save();render();notify('Cadangan berhasil dipulihkan')}
        }
        input.value='';
      };
      reader.onerror=()=>{notify('Berkas tidak bisa dibaca');input.value=''};
      reader.readAsText(file);
    }

    function onChange(e){
      const el=e.target,a=el.dataset.action;

      const cityPick=el.closest('[data-city-pick]');
      if(cityPick&&cityPick.value!==''){
        const c=applyCity(cityPick.value);
        if(!c)return;
        save();render();notify(`Lokasi diatur ke ${c[0]}`);return;
      }

      const prayerField=el.closest('[data-prayer-setting]');
      if(prayerField){
        const key=prayerField.dataset.prayerSetting;
        if(key.startsWith('adjust.')){
          const part=key.slice(7),n=Math.round(Number(prayerField.value));
          db.settings.prayerAdjust||={};
          if(ADJUST_FIELDS.some(f=>f[0]===part))db.settings.prayerAdjust[part]=Number.isFinite(n)?Math.max(-30,Math.min(30,n)):0;
          save();render();return;
        }
        const value=['latitude','longitude','imsakOffset'].includes(key)?(prayerField.value===''?null:Number(prayerField.value)):prayerField.value;
        db.settings[key]=value;save();render();return;
      }

      if(a==='fast-date'&&el.closest('#syawal-tracker')){addFast('syawal',el.value);return}
      if(el.id==='import-file'){importBackup(el);return}
      if(a==='zakat-paid'){update(()=>db.zakatFitrahPaid=el.checked);return}

      if(a==='prayer'||a==='task'||a==='fast'||a==='habit'||a==='prep'||a==='water'){
        const checked=el.checked;
        update(()=>{
          const i=Number(el.dataset.value);
          if(a==='prayer')dayRecord().prayers[i]=checked;
          else if(a==='task')dayRecord().tasks[i]=checked;
          else if(a==='fast')dayRecord().fast=checked;
          else if(a==='water')dayRecord().water[i]=checked;
          else if(a==='prep')db.prepDone=db.prepDone.includes(i)?db.prepDone.filter(x=>x!==i):[...db.prepDone,i];
          else db.habits[`${keyOf(new Date())}-${i}`]=checked;
        });
      }
      else if(a==='date'){ui.selectedDate=el.value;render()}
      else if(a==='mood')update(()=>dayRecord().mood=Number(el.value));
      else if(a==='pages')update(()=>dayRecord().pages=Math.max(0,Number(el.value)||0));
      else if(a==='juz')update(()=>dayRecord().juz=Math.max(0,Math.min(30,Number(el.value)||0)));
      else if(a==='sadaqah')update(()=>dayRecord().sadaqah=Math.max(0,Number(el.value)||0));
      else if(a==='fast-date')addFast(phaseInfo().key==='prep'?'preRamadan':'syawal',el.value);
      else if(a==='family-check')update(()=>db.family[Number(el.dataset.value)].done=el.checked);
      else if(a==='note')update(()=>dayRecord().note=el.value);
      else if(a==='pages-step'){}
      else if(el.dataset.setting)update(()=>{
        const key=el.dataset.setting,textFields=['displayName','city','ramadanStart','qadhaDeadline','theme'].includes(key),value=textFields?el.value:el.value===''?0:Number(el.value);
        db.settings[key]=value;render();
      });
    }

    function onInput(e){
      const el=e.target,a=el.dataset.action;
      if(a==='note'){dayRecord().note=el.value;save()}
      else if(el.dataset.setting&&['displayName','city'].includes(el.dataset.setting)){
        db.settings[el.dataset.setting]=el.value;save();
        if(el.dataset.setting==='displayName'){const hi=document.getElementById('side-hi');if(hi)hi.textContent=`Assalamu’alaikum, ${(el.value||'Sahabat').trim().split(/\s+/)[0]||'Sahabat'}! 👋`}
      }
      const field=el.dataset.cardField;
      if(field){
        db.card[field]=el.value;save();
        const preview=document.getElementById(`card-preview-${field}`);
        if(preview)preview.textContent=el.value||(field==='sender'?db.settings.displayName:'');
      }
    }

    document.addEventListener('click',onClick);
    document.addEventListener('change',onChange);
    document.addEventListener('input',onInput);
    function downloadCard(){const card=db.card,canvas=document.createElement('canvas');canvas.width=1200;canvas.height=750;const context=canvas.getContext('2d'),background=context.createLinearGradient(0,0,1200,750);background.addColorStop(0,'#142d27');background.addColorStop(.58,'#294235');background.addColorStop(1,'#503a24');context.fillStyle=background;context.fillRect(0,0,1200,750);context.strokeStyle='rgba(239,187,120,.45)';context.lineWidth=2;for(const [x,y,r] of [[85,90,220],[1110,690,260]]){context.beginPath();context.arc(x,y,r,0,Math.PI*2);context.stroke();context.beginPath();context.arc(x,y,r+28,0,Math.PI*2);context.stroke()}context.textAlign='center';context.fillStyle='#efbb78';context.font='48px Georgia';context.fillText('☾',600,145);context.font='700 24px Sora, sans-serif';context.fillText('IDULFITRI',600,205);context.fillStyle='#f4d49c';context.font='700 58px Sora, sans-serif';context.fillText('Mohon Maaf Lahir & Batin',600,295);context.fillStyle='#f1f3eb';context.font='500 32px "Inter", sans-serif';if(card.recipient)context.fillText(`Untuk ${card.recipient}`,600,365,{maxWidth:1000});const words=(card.message||'').split(/\s+/),lines=[];let line='';for(const word of words){const test=line?`${line} ${word}`:word;if(context.measureText(test).width>850&&line){lines.push(line);line=word}else line=test}if(line)lines.push(line);context.font='400 27px "Inter", sans-serif';context.fillStyle='#f1f3eb';lines.slice(0,4).forEach((text,i)=>context.fillText(text,600,430+i*40,{maxWidth:900}));context.fillStyle='#efbb78';context.font='600 23px "Inter", sans-serif';context.fillText(`Dari, ${card.sender||db.settings.displayName}`,600,650,{maxWidth:1000});canvas.toBlob(blob=>{if(!blob){notify('Kartu gagal dibuat');return}const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='kartu-lebaran-ramadhanpro.png';link.click();URL.revokeObjectURL(link.href);notify('Kartu Lebaran berhasil diunduh')},'image/png')}

    setInterval(()=>{document.querySelectorAll('[data-at]').forEach(el=>{const d=Number(el.dataset.at)-Date.now();if(d<=0){if(ui.view==='home')render();return}el.textContent=fmtCountdown(d)})},1000);
    /* Pemasangan PWA: event dari browser disimpan, tombol "Pasang" langsung memunculkan jendela pemasangan. */
    let installEvent=window.__installEvent||null;
    const IOS=isIos(navigator.userAgent,navigator.platform,navigator.maxTouchPoints);
    function currentInstallMode(){return installMode({hasPrompt:Boolean(installEvent),standalone:isStandalone(window),ios:IOS})}
    function syncInstall(){document.documentElement.dataset.install=currentInstallMode()}
    window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;syncInstall()});
    window.addEventListener('appinstalled',()=>{installEvent=null;syncInstall();notify('RamadhanPro berhasil dipasang')});


    /* Kolom tanggal: tampil & diketik sebagai tanggal/bulan/tahun; input date asli tersembunyi untuk pemilih kalender dan logika lama. */
    document.addEventListener('click',event=>{const b=event.target.closest?.('[data-dmy-pick]');if(!b)return;const n=b.parentNode.querySelector('.dmy-native');try{n.showPicker()}catch{n.focus();n.click()}});
    document.addEventListener('change',event=>{const t=event.target;if(t.classList?.contains('dmy-native')){const x=t.parentNode.querySelector('.dmy-text');if(x)x.value=t.value?fmtDMY(t.value):'';return}
      if(!t.classList?.contains('dmy-text'))return;const n=t.parentNode.querySelector('.dmy-native'),raw=t.value.trim();if(!raw){t.value=n.value?fmtDMY(n.value):'';return}
      const iso=parseDMY(raw);if(!iso||(n.max&&iso>n.max)||(n.min&&iso<n.min)){notify(!iso?'Tulis tanggal sebagai tanggal/bulan/tahun, contoh 20/2/2027.':'Tanggal di luar batas yang diizinkan.');t.value=n.value?fmtDMY(n.value):'';return}
      t.value=fmtDMY(iso);n.value=iso;n.dispatchEvent(new Event('change',{bubbles:true}))});
    /* Pencarian di header: daftar hasil muncul saat mengetik (lihat src/search.js).
       Memilih hasil membuka halaman yang tepat, menggulir ke bagiannya, lalu menyorotnya sebentar. */
    const SEARCH_INDEX=buildIndex(DOA);
    function revealSearchTarget(item){
      const main=document.getElementById('main');if(!main)return;
      let el=null;
      if(item.id)el=document.getElementById(item.id);
      if(!el&&item.sel)el=main.querySelector(item.sel);
      if(!el&&item.find){const want=item.find.map(fold);const h=[...main.querySelectorAll('h2')].find(x=>want.some(w=>fold(x.textContent).includes(w)));if(h)el=h.closest('.panel')||h.closest('.section-title')||h}
      if(el&&item.doaIndex!=null){const d=[...el.querySelectorAll('details.doa')][item.doaIndex];if(d){d.open=true;el=d}}
      if(!el){notify('Bagian ini belum tampil di fase Ramadhan sekarang.');scrollToTop();return}
      el.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
      flash(el);
      if(el.classList.contains('section-title')&&el.nextElementSibling)flash(el.nextElementSibling);
    }
    function openSearchResult(item){
      if(item.run==='install'){document.querySelector('[data-action="install"]')?.click();return}
      if(item.run==='help'){document.getElementById('app-dialog')?.showModal();return}
      ui.view=item.view;if(ui.view==='calendar')ui.calMonth=null;
      render();
      requestAnimationFrame(()=>requestAnimationFrame(()=>revealSearchTarget(item)));
    }
    attachSearchUI({index:SEARCH_INDEX,onPick:openSearchResult,esc});
    syncInstall();
    {const v=new URLSearchParams(location.search).get('view');if(['home','calendar','daily','plan','report','settings'].includes(v))ui.view=v}
    render();
    const startupScreen=document.getElementById('startup-screen'),loginScreen=document.getElementById('login-screen'),profileForm=document.getElementById('profile-form'),profileInput=document.getElementById('profile-name-input');
    function profileIsReady(){try{return localStorage.getItem('ramadhanpro-profile-ready')==='1'}catch{return false}}
    function applyCity(index){const c=CITIES[Number(index)];if(!c)return null;Object.assign(db.settings,{city:c[0],latitude:c[1],longitude:c[2],timezone:c[3]});if(c[4])db.settings.prayerMethod=c[4];return c}
    /* Onboarding 3 langkah: nama → kota & awal Ramadhan → notifikasi. Semua langkah selain nama opsional. */
    const onbNote=document.getElementById('onb-note'),onbBack=document.getElementById('onb-back'),onbNext=document.getElementById('onb-next'),onbCity=document.getElementById('onb-city'),onbStart=(()=>{const slot=document.getElementById('onb-start-slot');slot.innerHTML=dateInput('id="onb-start"');slot.querySelector('.dmy-text').id='onb-start-text';return slot.querySelector('.dmy-native')})(),onbNotify=document.getElementById('onb-notify'),onb={step:1,notify:false};
    onbCity.insertAdjacentHTML('beforeend',CITIES.map((c,i)=>`<option value="${esc(i)}">${esc(c[0])}</option>`).join(''));
    function onbMessage(text,isError=false){onbNote.textContent=text;onbNote.classList.toggle('onb-error',isError)}
    function onbShow(n){onb.step=n;document.querySelectorAll('[data-onb-step]').forEach(el=>{el.hidden=Number(el.dataset.onbStep)!==n});document.querySelectorAll('#onb-steps li').forEach((li,i)=>li.classList.toggle('on',i<n));onbBack.hidden=n===1;onbNext.innerHTML=n===3?'Mulai <span aria-hidden="true">✓</span>':'Lanjutkan <span aria-hidden="true">→</span>';onbMessage('');document.querySelector(`[data-onb-step="${n}"] input,[data-onb-step="${n}"] select,[data-onb-step="${n}"] button`)?.focus()}
    function finishProfile(name='',extra={}){
      db.settings.displayName=name.trim()||'Sahabat';
      if(extra.cityIndex!==undefined&&extra.cityIndex!=='')applyCity(extra.cityIndex);
      if(/^\d{4}-\d{2}-\d{2}$/.test(extra.start||''))db.settings.ramadanStart=extra.start;
      if(extra.notify&&'Notification'in window&&Notification.permission==='granted'&&prayerSchedule())db.settings.reminders=true;
      save();try{localStorage.setItem('ramadhanpro-profile-ready','1')}catch{}ensurePersistence();loginScreen.hidden=true;render()}
    /* Pembaruan: banner muncul begitu layar pembuka selesai (atau segera bila pembaruan baru siap sesudahnya). */
    const updateBanner=document.getElementById('update-banner');let pendingUpdate=null,updateDismissed=false;
    function showUpdateBanner(){if(!pendingUpdate||updateDismissed||!startupScreen.hidden)return;updateBanner.hidden=false;requestAnimationFrame(()=>updateBanner.classList.add('show'))}
    function hideUpdateBanner(){updateBanner.classList.remove('show');window.setTimeout(()=>{updateBanner.hidden=true},260)}
    document.getElementById('update-later').addEventListener('click',()=>{updateDismissed=true;hideUpdateBanner()});
    document.getElementById('update-now').addEventListener('click',()=>{if(!pendingUpdate)return;const btn=document.getElementById('update-now');btn.disabled=true;btn.textContent='Memperbarui…';try{persistNow()}catch{}applyUpdate({worker:pendingUpdate,serviceWorker:navigator.serviceWorker,reload:()=>location.reload()})});
    if('serviceWorker' in navigator&&import.meta.env?.PROD){
      const start=()=>watchForUpdates({serviceWorker:navigator.serviceWorker,swUrl:new URL('./sw.js',document.baseURI).href,scope:new URL('./',document.baseURI).href,onUpdate:worker=>{pendingUpdate=worker;showUpdateBanner()}}).catch(()=>{});
      document.readyState==='complete'?start():window.addEventListener('load',start,{once:true});
    }
    window.setTimeout(()=>{startupScreen.classList.add('is-leaving');window.setTimeout(()=>{startupScreen.hidden=true;showUpdateBanner();if(!profileIsReady()){profileInput.value=db.settings.displayName==='Sahabat'?'':db.settings.displayName;loginScreen.hidden=false;profileInput.focus()}},550)},900);
    {const v=estimateRamadanStart(keyOf(new Date()),0)||db.settings.ramadanStart;onbStart.value=v;document.getElementById('onb-start-text').value=fmtDMY(v)}
    profileForm.addEventListener('submit',event=>{event.preventDefault();
      if(onb.step===1){if(!profileInput.value.trim()){onbMessage('Tulis nama panggilanmu, atau pilih “Lanjut tanpa mengisi nama”.',true);profileInput.focus();return}onbShow(2);return}
      if(onb.step===2){onbShow(3);return}
      finishProfile(profileInput.value,{cityIndex:onbCity.value,start:onbStart.value,notify:onb.notify})});
    onbBack.addEventListener('click',()=>onbShow(Math.max(1,onb.step-1)));
    onbNotify.addEventListener('click',async()=>{
      if(!('Notification'in window)){onbMessage('Browser ini tidak mendukung notifikasi. Kamu tetap bisa memakai berkas .ics dari halaman Kalender.',true);return}
      if(!onbCity.value){onbMessage('Pilih kota di langkah sebelumnya agar jadwal bisa dihitung, lalu kembali ke sini.',true);return}
      const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
      onb.notify=permission==='granted';onbNotify.disabled=onb.notify;
      onbMessage(onb.notify?'Notifikasi diizinkan. Pengingat aktif selama RamadhanPro terbuka.':'Izin tidak diberikan. Tidak apa-apa, kamu bisa mengaturnya nanti di Pengaturan.',!onb.notify)});
    document.getElementById('profile-skip').addEventListener('click',()=>finishProfile());
