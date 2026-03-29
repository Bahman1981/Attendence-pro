// ============================================================
// 🔒 SECURITY: منع أدوات المطور والنقر الأيمن
// ============================================================
document.addEventListener('contextmenu', (e) => {
  // ✅ السماح بكليك يمين على عناصر التمرير والإدخال
  const allowed = e.target.closest(
    'input, textarea, select, a, [contenteditable], .tbl-wrap, .page-body, .inbox-scrl, .sb-nav, .wa-scope, .modal, .hm-body'
  );
  if (!allowed) e.preventDefault();
});

document.addEventListener('keydown', (e) => {
  // استثناء نماذج الإدخال
  if (e.target.matches('input, textarea, select, [contenteditable]')) {
    return;
  }

  const isDevTools =
    e.key === 'F12' ||
    (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
    (e.ctrlKey && e.key === 'U');

  if (isDevTools) {
    e.preventDefault();
  }
});
// ============================================================


// ============================================================
// 🌐 OFFLINE / ONLINE MODE DETECTION
// ============================================================
let IS_OFFLINE = !navigator.onLine;

function updateOfflineBanner() {
  let banner = document.getElementById('offlineBanner');
  if (!navigator.onLine) {
    IS_OFFLINE = true;
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'offlineBanner';
      banner.style.cssText = `
        position:fixed;top:0;left:0;right:0;z-index:99999;
        background:linear-gradient(90deg,#c62828,#e53935);
        color:#fff;text-align:center;padding:7px 16px;
        font-size:.82rem;font-weight:700;letter-spacing:.5px;
        display:flex;align-items:center;justify-content:center;gap:8px;
        box-shadow:0 2px 8px rgba(0,0,0,.25);
        animation:slideDown .3s ease;
      `;
      banner.innerHTML = `<span style="font-size:1.1rem">📵</span> أنت الآن في وضع عدم الاتصال — التغييرات محفوظة محلياً`;
      document.body.prepend(banner);
    }
    showPWANotification('وضع عدم الاتصال', 'التطبيق يعمل بدون إنترنت. التغييرات محفوظة محلياً.', 'offline');
  } else {
    IS_OFFLINE = false;
    if (banner) {
      banner.style.animation = 'fadeOut .3s ease forwards';
      setTimeout(() => banner?.remove(), 300);
    }
    showToast('✅ عاد الاتصال بالإنترنت', 't-ok', 3000);
    showPWANotification('اتصال مستعاد', 'تم استعادة الاتصال بالإنترنت.', 'online');
  }
}

window.addEventListener('online',  updateOfflineBanner);
window.addEventListener('offline', updateOfflineBanner);
document.addEventListener('DOMContentLoaded', () => {
  if (!navigator.onLine) updateOfflineBanner();
});

// ============================================================
// 🔔 PWA PUSH / LOCAL NOTIFICATIONS
// ============================================================
let NOTIF_PERMISSION = Notification?.permission || 'default';

async function requestNotifPermission() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') { NOTIF_PERMISSION = 'granted'; return true; }
  if (Notification.permission === 'denied')  { NOTIF_PERMISSION = 'denied';  return false; }
  const perm = await Notification.requestPermission();
  NOTIF_PERMISSION = perm;
  return perm === 'granted';
}

// إشعار مخصص حسب الحالة
function showPWANotification(title, body, type = 'info') {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const icons = {
    success : 'icons/icon-192.png',
    error   : 'icons/icon-192.png',
    offline : 'icons/icon-192.png',
    online  : 'icons/icon-192.png',
    warning : 'icons/icon-192.png',
    info    : 'icons/icon-192.png',
    message : 'icons/icon-192.png',
    absent  : 'icons/icon-192.png',
  };

  const badges = {
    success : '✅', error : '❌', offline : '📵',
    online  : '🌐', warning : '⚠️', info : 'ℹ️',
    message : '✉️', absent  : '🔴',
  };

  const options = {
    body,
    icon  : icons[type]  || 'icons/icon-192.png',
    badge : 'icons/icon-96.png',
    tag   : `attendance-${type}-${Date.now()}`,
    dir   : 'rtl',
    lang  : 'ar',
    vibrate: [100, 50, 100],
    requireInteraction: type === 'error' || type === 'absent',
    data  : { url: './', type },
  };

  try {
    new Notification(`${badges[type] || ''} ${title}`, options);
  } catch(e) {
    console.warn('Notification failed:', e);
  }
}

// طلب الإذن عند أول تفاعل للمستخدم
document.addEventListener('click', () => {
  if (Notification?.permission === 'default') requestNotifPermission();
}, { once: true });

// ============================================================
// 💾 ENHANCED dbSave - مع إشعارات حالة الحفظ
// ============================================================
function dbSaveWithNotif(context = '') {
  try {
    dbSave(); // استدعاء دالة الحفظ الأصلية
    // Toast داخل التطبيق
    const msg = context ? `✅ تم الحفظ: ${context}` : '✅ تم الحفظ بنجاح';
    showToast(msg, 't-ok', 2500);
  } catch(e) {
    showToast('❌ فشل الحفظ — تأكد من مساحة التخزين', 't-err', 4000);
    showPWANotification('فشل الحفظ', 'تعذّر حفظ البيانات. تأكد من مساحة التخزين المتاحة.', 'error');
  }
}

// ============================================================
// 📤 FILE UPLOAD NOTIFICATIONS - إشعارات رفع الملفات
// ============================================================
function notifyFileUpload(status, fileName = '', extra = '') {
  const cases = {
    success: {
      toast  : `✅ تم رفع "${fileName}" بنجاح`,
      toastType: 't-ok',
      title  : 'تم رفع الملف',
      body   : `تم حفظ "${fileName}" بنجاح.${extra ? ' ' + extra : ''}`,
      type   : 'success',
    },
    error: {
      toast  : `❌ فشل رفع "${fileName}"`,
      toastType: 't-err',
      title  : 'فشل رفع الملف',
      body   : `تعذّر رفع "${fileName}". ${extra || 'حاول مجدداً.'}`,
      type   : 'error',
    },
    toolarge: {
      toast  : `⚠️ الملف "${fileName}" كبير جداً`,
      toastType: 't-warn',
      title  : 'حجم الملف كبير',
      body   : `"${fileName}" يتجاوز الحجم المسموح.`,
      type   : 'warning',
    },
    wrongtype: {
      toast  : `⚠️ نوع الملف "${fileName}" غير مدعوم`,
      toastType: 't-warn',
      title  : 'نوع ملف غير مدعوم',
      body   : `"${fileName}" — يُقبل فقط: ${extra || 'PDF, JPG, PNG'}`,
      type   : 'warning',
    },
  };

  const c = cases[status] || cases.error;
  showToast(c.toast, c.toastType, 3500);
  showPWANotification(c.title, c.body, c.type);
}

// ============================================================
// 🔴 ABSENCE ALERT - تنبيه عند تجاوز حد الغياب
// ============================================================
function notifyAbsenceAlert(studentName, absCount, threshold) {
  const msg = `الطالب "${studentName}" تجاوز حد الغياب (${absCount}/${threshold} يوم)`;
  showToast(`🔴 ${msg}`, 't-err', 5000);
  showPWANotification('تحذير غياب', msg, 'absent');
}

// ============================================================
// ✉️ MESSAGE NOTIFICATION - تنبيه رسالة جديدة
// ============================================================
function notifyNewMessage(fromName, subject) {
  const msg = `رسالة جديدة من ${fromName}: "${subject}"`;
  showToast(`✉️ ${msg}`, 't-info', 4000);
  showPWANotification('رسالة جديدة', msg, 'message');
}

// ============================================================
// 🎨 Extra CSS animations (injected once)
// ============================================================
(function injectAnimations() {
  if (document.getElementById('pwa-anim-style')) return;
  const style = document.createElement('style');
  style.id = 'pwa-anim-style';
  style.textContent = `
    @keyframes slideDown {
      from { transform: translateY(-100%); opacity: 0; }
      to   { transform: translateY(0);     opacity: 1; }
    }
    @keyframes fadeOut {
      from { opacity: 1; }
      to   { opacity: 0; transform: translateY(-100%); }
    }
    .t-ok   { background: var(--ok,   #43a047) !important; color:#fff !important; }
    .t-err  { background: var(--err,  #e53935) !important; color:#fff !important; }
    .t-warn { background: var(--gold, #f9a825) !important; color:#222 !important; }
    .t-info { background: var(--royal,#3949ab) !important; color:#fff !important; }
  `;
  document.head.appendChild(style);
})();

// ============================================================

/* ══ 0. STORAGE ENGINE ═══════════════════════════════════ */
const DB_KEY = 'attendance_sys_v4';
const DB_NOTIF_KEY = 'attendance_notifs_v4';

function dbSave(){
  try{
    const data={SCHOOLS,STUS,TEAS,MSGS,MSG_ID_CTR,SCHEDULE,SCH_ID_CTR,PARENT_ACCOUNTS,RECS,savedAt:Date.now()};
    localStorage.setItem(DB_KEY, JSON.stringify(data));
    showStorageBadge(true);
  }catch(e){
    console.warn('Save failed',e);
    showToast('⚠️ فشل الحفظ: مساحة التخزين ممتلئة','t-warn');
  }
}

function dbLoad(){
  try{
    const raw=localStorage.getItem(DB_KEY);
    if(!raw) return false;
    const data=JSON.parse(raw);
    if(data.SCHOOLS) SCHOOLS.splice(0,SCHOOLS.length,...data.SCHOOLS);
    if(data.STUS)    STUS.splice(0,STUS.length,...data.STUS);
    if(data.TEAS)    TEAS.splice(0,TEAS.length,...data.TEAS);
    if(data.MSGS)    MSGS.splice(0,MSGS.length,...data.MSGS);
    if(data.SCHEDULE) SCHEDULE.splice(0,SCHEDULE.length,...data.SCHEDULE);
    if(data.PARENT_ACCOUNTS) PARENT_ACCOUNTS.splice(0,PARENT_ACCOUNTS.length,...data.PARENT_ACCOUNTS);
    if(data.MSG_ID_CTR) MSG_ID_CTR=data.MSG_ID_CTR;
    if(data.SCH_ID_CTR) SCH_ID_CTR=data.SCH_ID_CTR;
    if(data.RECS){
      Object.keys(RECS).forEach(k=>delete RECS[k]);
      Object.assign(RECS, data.RECS);
    }
    return data.savedAt;
  }catch(e){
    console.warn('Load failed',e);
    setTimeout(()=>showToast('⚠️ تعذر تحميل البيانات المحفوظة — تم استخدام البيانات الافتراضية','t-warn',5000),500);
    return false;
  }
}

function dbClear(){
  localStorage.removeItem(DB_KEY);
  localStorage.removeItem(DB_NOTIF_KEY);
  showToast('🗑️ تم مسح جميع البيانات المحفوظة','t-warn');
}

function showStorageBadge(saved){
  const el=document.getElementById('storageBadge');
  if(!el) return;
  if(saved){
    el.className='storage-badge visible';
    el.innerHTML='✅ محفوظ';
    setTimeout(()=>{if(el){el.innerHTML='💾 محفوظ محلياً';el.classList.add('visible');}},1500);
  }
}

/* ══ 0.1. NOTIFICATIONS ENGINE ═══════════════════════════ */
let NOTIFS = [];
let NOTIF_ID = 100;

function notifLoad(){
  try{
    const raw=localStorage.getItem(DB_NOTIF_KEY);
    if(raw) NOTIFS=JSON.parse(raw);
  }catch(e){}
}
function notifSave(){
  try{ localStorage.setItem(DB_NOTIF_KEY,JSON.stringify(NOTIFS.slice(0,50))); }catch(e){}
}

function addNotif(type,icon,text,link){
  const n={id:'n'+(++NOTIF_ID),type,icon,text,time:new Date().toISOString(),read:false,link:link||null};
  NOTIFS.unshift(n);
  notifSave();
  refreshNotifBadge();
  return n;
}

function markNotifRead(id){
  const n=NOTIFS.find(z=>z.id===id);
  if(n) n.read=true;
  notifSave();
  refreshNotifBadge();
}

function markAllNotifsRead(){
  NOTIFS.forEach(n=>n.read=true);
  notifSave();
  refreshNotifBadge();
}

function refreshNotifBadge(){
  const unread=NOTIFS.filter(n=>!n.read).length;
  document.querySelectorAll('.notif-count').forEach(el=>{
    el.textContent=unread>9?'9+':unread||'';
    el.style.display=unread?'flex':'none';
  });
}

/* Generate notifications from current data */
function generateAutoNotifs(){
  const existing=new Set(NOTIFS.map(n=>n._ref||''));
  // Excessive absence alerts
  STUS.filter(s=>s.abs>=10).forEach(s=>{
    const ref=`abs_${s.id}_${s.abs}`;
    if(!existing.has(ref)){
      const n=addNotif('warn','⚠️',`الطالب ${s.name} تجاوز ${s.abs} يوم غياب`,'alerts');
      n._ref=ref;
    }
  });
  // Unread messages
  const myEmail=G.user?.email;
  if(myEmail){
    const unreadMsgs=MSGS.filter(m=>(m.toIds||[]).includes(myEmail)&&!(m.readBy||[]).includes(myEmail));
    unreadMsgs.forEach(m=>{
      const ref=`msg_${m.id}_${myEmail}`;
      if(!existing.has(ref)){
        const n=addNotif('info','💬',`رسالة جديدة: ${m.subject||'رسالة بدون عنوان'}`,'messages');
        n._ref=ref;
      }
    });
  }
  notifSave();
}

function toggleNotifPanel(){
  const existing=document.getElementById('notifPanel');
  if(existing){existing.remove();return;}
  generateAutoNotifs();
  const unread=NOTIFS.filter(n=>!n.read).length;
  const iconMap={warn:'ni-warn',info:'ni-info',ok:'ni-ok',err:'ni-err'};
  const fmtT=iso=>{
    const d=new Date(iso),now=new Date(),diff=now-d;
    if(diff<60000)return 'الآن';
    if(diff<3600000)return Math.floor(diff/60000)+'د';
    if(diff<86400000)return d.toLocaleTimeString('ar',{hour:'2-digit',minute:'2-digit'});
    return d.toLocaleDateString('ar-SA',{month:'short',day:'numeric'});
  };
  const panel=document.createElement('div');
  panel.id='notifPanel';
  panel.className='notif-panel';
  panel.innerHTML=`
    <div class="notif-head">
      <div class="notif-title">🔔 الإشعارات ${unread?`<span style="background:var(--err);color:#fff;border-radius:10px;padding:1px 7px;font-size:.65rem;margin-right:6px">${unread}</span>`:''}</div>
      <div style="display:flex;gap:8px">
        ${unread?`<button onclick="markAllNotifsRead();document.getElementById('notifPanel')?.remove();refreshNotifBadge()" style="background:none;border:none;font-size:.72rem;color:var(--royal-l);cursor:pointer;font-weight:700">قراءة الكل</button>`:''}
        <button onclick="document.getElementById('notifPanel')?.remove()" style="background:none;border:none;font-size:1.1rem;cursor:pointer;color:var(--text3)">✕</button>
      </div>
    </div>
    <div class="notif-list">
      ${NOTIFS.length===0?`<div class="notif-empty">📭 لا توجد إشعارات</div>`:
        NOTIFS.slice(0,20).map(n=>`
          <div class="notif-item ${n.read?'':'unread'}" onclick="markNotifRead('${n.id}');${n.link?`setpg(n.link);`:''}document.getElementById('notifPanel')?.remove()">
            <div class="notif-icon ${iconMap[n.type]||'ni-info'}">${n.icon}</div>
            <div class="notif-body">
              <div class="notif-text">${n.text}</div>
              <div class="notif-time">${fmtT(n.time)}</div>
            </div>
            ${!n.read?`<div style="width:8px;height:8px;background:var(--royal-l);border-radius:50%;margin-top:6px;flex-shrink:0"></div>`:''}
          </div>`).join('')}
    </div>
    <div class="notif-footer">
      <button onclick="NOTIFS=[];notifSave();refreshNotifBadge();document.getElementById('notifPanel')?.remove()"
        style="background:none;border:none;font-size:.74rem;color:var(--err);cursor:pointer;font-weight:600">🗑️ مسح الكل</button>
      <span style="font-size:.7rem;color:var(--text3)">${NOTIFS.length} إشعار</span>
    </div>`;
  document.body.appendChild(panel);
  // Close on outside click
  setTimeout(()=>{
    document.addEventListener('click',function h(e){
      if(!panel.contains(e.target)&&!e.target.closest('.nbell')){panel.remove();document.removeEventListener('click',h);}
    });
  },50);
}

/* Toast system */
function showToast(msg,type='',duration=3000){
  let wrap=document.getElementById('toastWrap');
  if(!wrap){wrap=document.createElement('div');wrap.id='toastWrap';wrap.className='toast-wrap';wrap.setAttribute('aria-live','polite');wrap.setAttribute('aria-atomic','false');document.body.appendChild(wrap);}
  while(wrap.children.length>=4) wrap.removeChild(wrap.firstChild);
  const t=document.createElement('div');
  t.className=`toast ${type}`;t.textContent=msg;
  wrap.appendChild(t);
  setTimeout(()=>{t.style.animation='toastOut .3s ease forwards';setTimeout(()=>t.remove(),300);},duration);
}

/* ══ CUSTOM CONFIRM DIALOG ══════════════════════════════════
   Replaces native confirm() which is BLOCKED in local file://
   and suppressed in many browsers/contexts.
   ═══════════════════════════════════════════════════════════ */
function showConfirm(msg,onYes){
  const d=document.createElement('div');
  d.className='mo';d.style.cssText='display:flex;z-index:99999';
  d.innerHTML=`<div class="mo-box" style="max-width:360px;text-align:center;padding:28px 24px">
    <div style="font-size:2rem;margin-bottom:12px">⚠️</div>
    <div style="font-size:.95rem;font-weight:700;margin-bottom:20px;color:var(--text);line-height:1.6">${msg}</div>
    <div class="bgrp" style="justify-content:center;gap:10px">
      <button class="btn b-d b-s" id="_cYes" style="min-width:90px">تأكيد</button>
      <button class="btn b-o b-s" id="_cNo" style="min-width:90px">إلغاء</button>
    </div></div>`;
  document.body.appendChild(d);
  d.querySelector('#_cYes').onclick=()=>{d.remove();onYes();};
  d.querySelector('#_cNo').onclick=()=>d.remove();
  d.addEventListener('click',e=>{if(e.target===d)d.remove();});
}

/* ══ 1. DATA ═════════════════════════════════════════════ */

const USERS={
  "99999":{pw:"super123",role:"superadmin",name:"أحمد المسؤول"},
  "10001":{pw:"admin123",role:"schooladmin",name:"سارة مديرة المدرسة",sId:"SCH001",sName:"مدرسة النور الدولية"},
  "10002":{pw:"teacher123",role:"teacher",name:"محمد المعلم",sId:"SCH001",sName:"مدرسة النور الدولية",classes:["5A","6B"]},
};
let SCHOOLS=[
  {id:"SCH001",name:"مدرسة النور الدولية",admin:"سارة أحمد",adminId:"1234567890",addr:"الرياض، حي النزهة",email:"10001",phone:"0114001234",logo:"🏫",stu:342,tea:28,att:94.2,
   studyDays:["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس"],periodsPerDay:7,absThreshold:10,
   classes:["5A","5B","6A","6B"],adminPw:"admin123"},
  {id:"SCH002",name:"أكاديمية المستقبل",admin:"خالد محمد",adminId:"0987654321",addr:"جدة، حي الروضة",email:"admin@school2.com",phone:"0126001234",logo:"🎓",stu:518,tea:41,att:91.7,
   studyDays:["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس"],periodsPerDay:6,
   classes:["4A","5A","6A"],adminPw:"admin456"},
  {id:"SCH003",name:"مدرسة الأمل الابتدائية",admin:"فاطمة علي",adminId:"1122334455",addr:"الدمام، حي الفيصلية",email:"admin@school3.com",phone:"0138001234",logo:"📚",stu:210,tea:18,att:96.1,
   studyDays:["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس"],periodsPerDay:6,
   classes:["3A","4A","5A"],adminPw:"admin789"},
];
let STUS=[
  {id:"1000000001",name:"عبدالله محمد الشمري",cls:"5A",grade:"الخامس",email:"s1@e.com",addr:"الرياض",att:95,abs:3,status:"حاضر",badges:["حضور كامل","طالب ملتزم"],parentName:"محمد الشمري",parentPhone:"0501234001"},
  {id:"1000000002",name:"نورة خالد العتيبي",cls:"5A",grade:"الخامس",email:"s2@e.com",addr:"الرياض",att:78,abs:12,status:"غائب بعذر",badges:[],parentName:"خالد العتيبي",parentPhone:"0501234002"},
  {id:"1000000003",name:"فيصل عبدالرحمن الدوسري",cls:"6B",grade:"السادس",email:"s3@e.com",addr:"الرياض",att:88,abs:7,status:"متأخر",badges:["تميز سلوكي"],parentName:"عبدالرحمن الدوسري",parentPhone:"0501234003"},
  {id:"1000000004",name:"ريم سعد القحطاني",cls:"6B",grade:"السادس",email:"s4@e.com",addr:"الرياض",att:99,abs:1,status:"حاضر",badges:["حضور كامل","طالب ملتزم","تميز سلوكي"],parentName:"سعد القحطاني",parentPhone:"0501234004"},
  {id:"1000000005",name:"ماجد طلال الحربي",cls:"5A",grade:"الخامس",email:"s5@e.com",addr:"الرياض",att:65,abs:20,status:"غائب بدون عذر",badges:[],parentName:"طلال الحربي",parentPhone:"0501234005"},
];
// Virtual parent email = "parent_" + student.id  (used as message address only, not a login)
const parentEmail = stuId => "parent_"+stuId;
const stuFromParentEmail = email => STUS.find(s=>"parent_"+s.id===email);
let TEAS=[
  {id:"2000000001",name:"محمد علي الزهراني",sub:"الرياضيات",email:"t1@s.com",addr:"الرياض",classes:["5A","6B"]},
  {id:"2000000002",name:"أمل حسن السالم",sub:"العلوم",email:"t2@s.com",addr:"الرياض",classes:["5A"]},
  {id:"2000000003",name:"يوسف إبراهيم المطيري",sub:"اللغة العربية",email:"t3@s.com",addr:"الرياض",classes:["6B"]},
];
const RECS={
  "1000000001":[
    {d:"2026-01-20",s:"حاضر"},{d:"2026-01-19",s:"حاضر"},{d:"2026-01-18",s:"حاضر"},{d:"2026-01-15",s:"غائب بعذر"},{d:"2026-01-14",s:"حاضر"},
    {d:"2026-01-13",s:"حاضر"},{d:"2026-01-12",s:"حاضر"},{d:"2026-01-11",s:"متأخر"},{d:"2026-01-08",s:"حاضر"},{d:"2026-01-07",s:"حاضر"},
    {d:"2026-01-06",s:"حاضر"},{d:"2026-01-05",s:"حاضر"},{d:"2026-02-30",s:"حاضر"},{d:"2026-02-29",s:"حاضر"},{d:"2026-02-26",s:"حاضر"},
    {d:"2026-02-25",s:"غائب بعذر"},{d:"2026-02-24",s:"حاضر"},{d:"2026-02-23",s:"حاضر"},{d:"2026-02-22",s:"حاضر"},{d:"2026-02-19",s:"حاضر"},
  ],
  "1000000002":[
    {d:"2026-01-20",s:"غائب بعذر"},{d:"2026-01-19",s:"غائب بدون عذر"},{d:"2026-01-18",s:"حاضر"},{d:"2026-01-15",s:"متأخر"},{d:"2026-01-14",s:"غائب بعذر"},
    {d:"2026-01-13",s:"غائب بدون عذر"},{d:"2026-01-12",s:"حاضر"},{d:"2026-01-11",s:"غائب بعذر"},{d:"2026-01-08",s:"حاضر"},{d:"2026-01-07",s:"غائب بدون عذر"},
    {d:"2026-01-06",s:"حاضر"},{d:"2026-01-05",s:"غائب بعذر"},{d:"2026-02-30",s:"غائب بدون عذر"},{d:"2026-02-29",s:"حاضر"},{d:"2026-02-26",s:"غائب بعذر"},
    {d:"2026-02-25",s:"غائب بدون عذر"},{d:"2026-02-24",s:"حاضر"},{d:"2026-02-23",s:"غائب بعذر"},{d:"2026-02-22",s:"حاضر"},{d:"2026-02-19",s:"متأخر"},
  ],
  "1000000003":[
    {d:"2026-01-20",s:"متأخر"},{d:"2026-01-19",s:"حاضر"},{d:"2026-01-18",s:"حاضر"},{d:"2026-01-15",s:"حاضر"},{d:"2026-01-14",s:"متأخر"},
    {d:"2026-01-13",s:"حاضر"},{d:"2026-01-12",s:"حاضر"},{d:"2026-01-11",s:"حاضر"},{d:"2026-01-08",s:"غائب بعذر"},{d:"2026-01-07",s:"حاضر"},
    {d:"2026-01-06",s:"حاضر"},{d:"2026-01-05",s:"حاضر"},{d:"2026-02-30",s:"حاضر"},{d:"2026-02-29",s:"متأخر"},{d:"2026-02-26",s:"حاضر"},
    {d:"2026-02-25",s:"حاضر"},{d:"2026-02-24",s:"حاضر"},{d:"2026-02-23",s:"غائب بعذر"},{d:"2026-02-22",s:"حاضر"},{d:"2026-02-19",s:"حاضر"},
  ],
  "1000000004":[
    {d:"2026-01-20",s:"حاضر"},{d:"2026-01-19",s:"حاضر"},{d:"2026-01-18",s:"حاضر"},{d:"2026-01-15",s:"حاضر"},{d:"2026-01-14",s:"حاضر"},
    {d:"2026-01-13",s:"حاضر"},{d:"2026-01-12",s:"حاضر"},{d:"2026-01-11",s:"حاضر"},{d:"2026-01-08",s:"حاضر"},{d:"2026-01-07",s:"حاضر"},
    {d:"2026-01-06",s:"حاضر"},{d:"2026-01-05",s:"حاضر"},{d:"2026-02-30",s:"حاضر"},{d:"2026-02-29",s:"حاضر"},{d:"2026-02-26",s:"حاضر"},
    {d:"2026-02-25",s:"حاضر"},{d:"2026-02-24",s:"حاضر"},{d:"2026-02-23",s:"حاضر"},{d:"2026-02-22",s:"حاضر"},{d:"2026-02-19",s:"حاضر"},
  ],
  "1000000005":[
    {d:"2026-01-20",s:"غائب بدون عذر"},{d:"2026-01-19",s:"غائب بدون عذر"},{d:"2026-01-18",s:"غائب بدون عذر"},{d:"2026-01-15",s:"متأخر"},{d:"2026-01-14",s:"حاضر"},
    {d:"2026-01-13",s:"غائب بدون عذر"},{d:"2026-01-12",s:"غائب بدون عذر"},{d:"2026-01-11",s:"حاضر"},{d:"2026-01-08",s:"غائب بدون عذر"},{d:"2026-01-07",s:"متأخر"},
    {d:"2026-01-06",s:"حاضر"},{d:"2026-01-05",s:"غائب بدون عذر"},{d:"2026-02-30",s:"غائب بدون عذر"},{d:"2026-02-29",s:"حاضر"},{d:"2026-02-26",s:"غائب بدون عذر"},
    {d:"2026-02-25",s:"متأخر"},{d:"2026-02-24",s:"حاضر"},{d:"2026-02-23",s:"غائب بدون عذر"},{d:"2026-02-22",s:"حاضر"},{d:"2026-02-19",s:"غائب بدون عذر"},
  ],
};

/* ── SCHEDULE DATA ── */
// periods: [{period, subject, teacherId, cls, day}]
let SCHEDULE = [
  {id:"sch1",day:"الأحد",period:1,cls:"5A",subject:"الرياضيات",teacherId:"2000000001"},
  {id:"sch2",day:"الأحد",period:2,cls:"5A",subject:"العلوم",teacherId:"2000000002"},
  {id:"sch3",day:"الأحد",period:3,cls:"5A",subject:"اللغة العربية",teacherId:"2000000003"},
  {id:"sch4",day:"الأحد",period:4,cls:"5A",subject:"الرياضيات",teacherId:"2000000001"},
  {id:"sch5",day:"الأحد",period:1,cls:"6B",subject:"الرياضيات",teacherId:"2000000001"},
  {id:"sch6",day:"الأحد",period:2,cls:"6B",subject:"اللغة العربية",teacherId:"2000000003"},
  {id:"sch7",day:"الاثنين",period:1,cls:"5A",subject:"العلوم",teacherId:"2000000002"},
  {id:"sch8",day:"الاثنين",period:2,cls:"5A",subject:"الرياضيات",teacherId:"2000000001"},
  {id:"sch9",day:"الاثنين",period:1,cls:"6B",subject:"اللغة العربية",teacherId:"2000000003"},
  {id:"sch10",day:"الاثنين",period:2,cls:"6B",subject:"الرياضيات",teacherId:"2000000001"},
  {id:"sch11",day:"الثلاثاء",period:1,cls:"5A",subject:"الرياضيات",teacherId:"2000000001"},
  {id:"sch12",day:"الثلاثاء",period:2,cls:"5A",subject:"العلوم",teacherId:"2000000002"},
  {id:"sch13",day:"الأربعاء",period:1,cls:"6B",subject:"الرياضيات",teacherId:"2000000001"},
  {id:"sch14",day:"الأربعاء",period:2,cls:"6B",subject:"اللغة العربية",teacherId:"2000000003"},
  {id:"sch15",day:"الخميس",period:1,cls:"5A",subject:"العلوم",teacherId:"2000000002"},
  {id:"sch16",day:"الخميس",period:2,cls:"5A",subject:"اللغة العربية",teacherId:"2000000003"},
];
let SCH_ID_CTR = 20;

/* ── PARENT PORTAL ACCOUNTS ── */
// Each parent has a PIN (4-6 digits) linked to student IDs
let PARENT_ACCOUNTS = [
  {id:"p1", name:"محمد الشمري", pin:"1234", stuIds:["1000000001"]},
  {id:"p2", name:"خالد العتيبي", pin:"2222", stuIds:["1000000002"]},
  {id:"p3", name:"عبدالرحمن الدوسري", pin:"3333", stuIds:["1000000003"]},
  {id:"p4", name:"سعد القحطاني", pin:"4444", stuIds:["1000000004"]},
  {id:"p5", name:"طلال الحربي", pin:"5555", stuIds:["1000000005"]},
];

/* ── MESSAGING DATA ── */
// Each message: {id, fromId, toIds, toAll, subject, body, time, readBy:[]}
// toIds = [] means broadcast (toAll=true)
// STRICT: each user only sees messages addressed to them or sent by them
let MSGS = [
  {id:"m1", fromId:"99999", toIds:["10001"], toAll:false,
   subject:"تهانٍ بمناسبة بدء العام الدراسي", body:"نتمنى لكم وللطلاب عاماً دراسياً موفقاً وناجحاً.", time:"2026-01-18T09:00:00", readBy:["99999"]},
  {id:"m2", fromId:"10001", toIds:["10002"], toAll:false,
   subject:"اجتماع المعلمين الأسبوعي", body:"يُذكّر بأن اجتماع المعلمين سيُعقد غداً الساعة الثانية ظهراً في قاعة الاجتماعات.", time:"2026-01-19T11:30:00", readBy:["10001"]},
  {id:"m3", fromId:"10001", toIds:[], toAll:true,
   subject:"إشعار عام: تغيير مواعيد الحصص", body:"يُعلم جميع المعلمين بأنه سيتم تعديل جدول الحصص ابتداءً من الأسبوع القادم. يرجى مراجعة الجدول الجديد.", time:"2026-01-20T08:00:00", readBy:["10001"]},
  {id:"m4", fromId:"10002", toIds:["10001"], toAll:false,
   subject:"طلب إجازة اضطرارية", body:"أرجو الموافقة على منحي إجازة اضطرارية يوم الأربعاء القادم لظروف عائلية.", time:"2026-01-20T10:15:00", readBy:["10002"]},
  // Parent messages (toId = "parent_<studentId>")
  {id:"m5", fromId:"10001", toIds:["parent_1000000002"], toAll:false,
   subject:"تنبيه غياب متكرر", body:"عزيزي ولي أمر الطالبة نورة خالد، نفيدكم بأن ابنتكم تجاوزت الحد المسموح من الغياب (12 يوماً). يرجى التواصل مع إدارة المدرسة.", time:"2026-01-20T09:00:00", readBy:["10001"]},
  {id:"m6", fromId:"10002", toIds:["parent_1000000005"], toAll:false,
   subject:"ملاحظة سلوكية", body:"ولي أمر الطالب ماجد، نودّ إعلامكم بأن الطالب يُظهر تحسناً ملحوظاً في التزامه الأخير رغم التأخيرات السابقة. نشجعكم على متابعته.", time:"2026-01-19T14:00:00", readBy:["10002"]},
];
let MSG_ID_CTR = 10;

/* ══ 2. STATE ════════════════════════════════════════════ */

const G={
  sc:"landing",user:null,impStack:[],selStudents:[],selTeachers:[],attSel:{},pg:"dashboard",stuCls:"all",repAbs:"all",attLogType:"all",dashCls:"all",
  attInp:{},tCls:"5A",attOk:false,adAttInp:{},adCls:"all",adAttOk:false,
  stuQ:"",parentId:"",parentRes:null,parentErr:"",
  authEmail:"",authPass:"",authErr:"",
  parentOpenMsgId:null,
  showPwAuth:false,
  settingsShowPw:false,
  settingsSaved:false,
  // attendance log filters
  attLogCls:"all", attLogQ:"", attLogSort:"all",
  schQ:"", teaQ:"",
  attLogPeriod:"all",  // all | week | month | 3m | 9m | 12m | custom
  attLogFrom:"", attLogTo:"",
  // reports sort
  repSortField:"att", repSortDir:"desc", repCls:"all",
  // school/student/teacher edit state
  editSchId:null, editStuId:null, editTeaId:null,
  // calendar
  calMonth: new Date().getMonth(), calYear: new Date().getFullYear(), calStuId: null,
  // analytics
  analCls:"all", analMetric:"att",
  // schedule
  schedCls:"5A", schedDay:"الأحد", schedEditId:null, schedEditDay:null, schedEditPeriod:null,
  // parent portal v2
  parentPin:"", parentPinErr:"", parentAccount:null, parentPg:"home",
  parentShowPin:false,
  // parent report date filter (per student)
  ppRepPeriod:{},   // {stuId: "all"|"week"|"month"|"3m"|"custom"}
  ppRepFrom:{},     // {stuId: "YYYY-MM-DD"}
  ppRepTo:{},       // {stuId: "YYYY-MM-DD"}
  parentReplyTo:null,  // {toEmail, subject, stuId}
  // dark mode
  darkMode: localStorage.getItem('darkMode')==='1',
  composerOpen:false,
  compRecipients:[],
  compToAll:false,
  compSubject:"",
  compBody:"",compRecipientType:"",compRecipientClass:"",compSelectedStudents:[],
};

/* ══ 3. HELPERS & UTILITIES ══════════════════════════════ */

const x=s=>String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const ini=n=>n?n.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join(""):"؟";
const pcls=p=>p>=90?"h":p>=75?"m":"l";
const scls=s=>({"حاضر":"sb-pr","غائب بعذر":"sb-ex","غائب بدون عذر":"sb-no","متأخر":"sb-la"})[s]||"";
const sem=s=>({"حاضر":"✅","غائب بعذر":"📋","غائب بدون عذر":"❌","متأخر":"⏰"})[s]||"•";
const avcl=i=>["av-b","av-g","av-p","av-o"][i%4];
const pb=(p,w)=>`<div class="pb"${w?` style="width:${w}"`:""}><div class="pf pf-${pcls(p)}" style="width:${p}%"></div></div>`;
const sc=(icon,ic,val,lbl,bdg,bcl)=>`<div class="scard"><div class="st"><div class="si ${ic}">${icon}</div>${bdg?`<span class="sbadge ${bcl}">${bdg}</span>`:""}</div><div class="sval">${val}</div><div class="slabel">${lbl}</div></div>`;
function bars(data){
  const mx=Math.max(...data.map(d=>d.v))||1;
  return `<div class="cbars">${data.map(d=>`<div class="cbw"><div class="cbv">${d.v}%</div><div class="cbar" style="height:${Math.round((d.v/mx)*88)}px;background:linear-gradient(180deg,${d.c1||'#3949ab'},${d.c2||'#7986cb'})"></div><div class="cbl">${d.l}</div></div>`).join("")}</div>`;
}
function pie(data){
  const tot=data.reduce((s,d)=>s+d.v,0)||1;let deg=0;
  const sg=data.map(d=>{const p=(d.v/tot)*360;const r=`${d.c} ${deg}deg ${deg+p}deg`;deg+=p;return r});
  return `<div class="pie-w"><div class="pie-c" style="background:conic-gradient(${sg.join(",")})"></div><div class="pie-leg">${data.map(d=>`<div class="pie-li"><div class="pie-dot" style="background:${d.c}"></div><span>${d.l}</span><span style="margin-right:auto;color:var(--royal);font-weight:800">${d.v}%</span></div>`).join("")}</div></div>`;
}

/* ══ 4. RENDER ENGINE ════════════════════════════════════ */

function render(){
  ["landing","auth","parent","parentPortal","dashboard"].forEach(s=>{
    const id="s"+s.charAt(0).toUpperCase()+s.slice(1);
    const el=document.getElementById(id);
    if(el) el.classList.toggle("H",G.sc!==s);
  });
  const dash=document.getElementById("sDashboard");
  if(dash)dash.classList.toggle("H",G.sc!=="dashboard");

  if(G.sc==="landing"){rl(document.getElementById("sLanding"))}
  else if(G.sc==="auth"){ra(document.getElementById("sAuth"))}
  else if(G.sc==="parent"){rp(document.getElementById("sParent"))}
  else if(G.sc==="parentPortal"){rParentPortal(document.getElementById("sParentPortal"))}
  else if(G.sc==="dashboard"){rd(document.getElementById("sDashboard"))}
}

function rl(el){
  el.innerHTML=`
    <div class="orb o1"></div><div class="orb o2"></div><div class="orb o3"></div>
    <div class="l-header">
      <div class="l-logo">🎓</div>
      <div class="l-title">نظام <span>تتبع الحضور</span> والغياب</div>
      <div class="l-sub">Student Attendance &amp; Tracking System</div>
    </div>
    <div class="l-cards">
      <div class="pcard">
        <div class="picon picon-a">🔐</div>
        <h3>دخول الحسابات</h3>
        <p>بوابة المسؤولين والمعلمين وإدارة المدارس</p>
        <div class="roles"><span class="rtag rt-s">⭐ مسؤول عام</span><span class="rtag rt-a">🏫 مدير مدرسة</span><span class="rtag rt-t">👩‍🏫 معلم</span></div>
        <button class="pbtn pbtn-a" onclick="goto('auth')">🔐 تسجيل الدخول</button>
      </div>
      <div class="pcard">
        <div class="picon picon-p">👨‍👩‍👧</div>
        <h3>بوابة ولي الأمر</h3>
        <p>سجّل دخولك برقم السر للوصول لبوابتك الكاملة مع التقويم والرسائل</p>
        <div style="display:flex;gap:8px;margin-bottom:10px">
          <div style="position:relative;flex:1">
            <input class="pinput" id="lPin" type="${G.parentShowPin?'text':'password'}"
              placeholder="رقم السر (4-6 أرقام)" style="margin-bottom:0;border-color:${G.parentPinErr?'#ef5350':'transparent'}"
              onkeydown="if(event.key==='Enter')gotoParentPin()">
            <button onclick="G.parentShowPin=!G.parentShowPin;render()"
              style="position:absolute;left:10px;top:50%;transform:translateY(-50%);background:none;border:none;color:rgba(255,255,255,.6);font-size:1rem;cursor:pointer">
              ${G.parentShowPin?'🙈':'👁️'}
            </button>
          </div>
        </div>
        ${G.parentPinErr?`<div style="color:#ef9a9a;font-size:.76rem;text-align:center;margin-bottom:8px;font-weight:700">⚠️ ${G.parentPinErr}</div>`:''}
        <button class="pbtn pbtn-p" onclick="gotoParentPin()" style="margin-bottom:8px">🔑 دخول بوابة ولي الأمر</button>
        <button onclick="gotoParentLegacy()" style="background:none;border:none;color:rgba(255,255,255,.45);font-size:.76rem;cursor:pointer;font-family:inherit;padding:4px">أو استعرض برقم هوية الطالب فقط ←</button>
      </div>
    </div>
    <div class="l-foot">
      <span>🔒 بيانات آمنة</span><span>📱 متوافق مع الجوال</span><span>🌐 عربي وإنجليزي</span>
      <span style="color:rgba(255,255,255,.2)">أرقام سر تجريبية: 1234 | 2222 | 3333</span>
      <span style="display:flex;align-items:center;gap:7px"><button class="dark-toggle" onclick="toggleDarkMode()" title="تبديل المظهر" style="opacity:.7"></button><span style="color:rgba(255,255,255,.3)">${G.darkMode?'🌙':'☀️'}</span></span>
    </div>`;
}
function goto(s){G.sc=s;render()}
function gotoParentPin(){
  const pin=(document.getElementById("lPin")||{}).value||"";
  if(!pin){G.parentPinErr="أدخل رقم السر";render();return;}
  const acct=PARENT_ACCOUNTS.find(p=>p.pin===pin.trim());
  if(!acct){G.parentPinErr="رقم السر غير صحيح";setTimeout(()=>{G.parentPinErr="";render();},2000);render();return;}
  G.parentAccount=acct;G.parentPinErr="";G.parentPg="home";G.sc="parentPortal";render();
}
function gotoParentLegacy(){
  G.parentId="";G.parentRes=null;G.parentErr="";G.sc="parent";render();
}
function gotoParent(){
  G.parentId=(document.getElementById("lPid")||{}).value||"";
  G.parentRes=null;G.parentErr="";G.sc="parent";
  if(G.parentId)doPS(G.parentId);
  render();
}

function ra(el){
  el.innerHTML=`
    <div class="orb o1"></div><div class="orb o2"></div>
    <div class="abox">
      <button class="aclose" onclick="goto('landing')">✕</button>
      <div class="atitle">تسجيل الدخول</div>
      <div class="asub">أدخل بياناتك للوصول إلى لوحة التحكم</div>
      <div class="demo">💡 <strong>بيانات تجريبية:</strong><br>99999 / super123<br>10001 / admin123<br>10002 / teacher123</div>
      ${G.authErr?`<div class="aerr">${x(G.authErr)}</div>`:""}
      <div class="afield"><label class="alabel">رقم الهوية / المعرّف</label><input class="ainput" id="aEm" type="number" value="${x(G.authEmail)}" placeholder="مثال: 10001" oninput="G.authEmail=this.value"></div>
      <div class="afield">
        <label class="alabel">كلمة المرور</label>
        <div style="position:relative">
          <input class="ainput" id="aPw" type="${G.showPwAuth?'text':'password'}" value="${x(G.authPass)}"
            onkeydown="if(event.key==='Enter')doLogin()" oninput="G.authPass=this.value"
            style="padding-left:44px">
          <button type="button" onclick="G.showPwAuth=!G.showPwAuth;render()"
            style="position:absolute;left:12px;top:50%;transform:translateY(-50%);background:none;border:none;
            font-size:1.1rem;cursor:pointer;color:var(--text3);padding:2px;line-height:1" title="إظهار/إخفاء كلمة المرور">
            ${G.showPwAuth?'🙈':'👁️'}
          </button>
        </div>
      </div>
      <button class="asub-btn" onclick="doLogin()">دخول ←</button>
    </div>`;
}
function doLogin(){
  const em=(document.getElementById("aEm").value||"").trim();
  const pw=document.getElementById("aPw").value;
  const u=USERS[em];
  if(!u||u.pw!==pw){G.authErr="بيانات الدخول غير صحيحة";render();return;}
  G.user={...u,email:em};G.authErr="";G.authEmail="";G.authPass="";G.pg="dashboard";G.sc="dashboard";render();
}

function rp(el){
  el.innerHTML=`
    <div class="prt-card">
      <div class="prt-head">
        <div class="prt-icon">👨‍👩‍👧</div>
        <h2>بوابة ولي الأمر</h2>
        <p>تتبع حضور ابنك/ابنتك بسهولة</p>
      </div>
      <div class="ff">
        <label class="fl" style="text-align:center;display:block">رقم هوية الطالب</label>
        <input class="fi" id="pIdI" value="${x(G.parentId)}" placeholder="أدخل 10 أرقام على الأقل" style="direction:ltr;text-align:center;letter-spacing:3px;font-size:1rem;font-weight:700" oninput="G.parentId=this.value;G.parentRes=null;G.parentErr=''" onkeydown="if(event.key==='Enter')doPS(this.value)">
        ${G.parentErr?`<div style="color:var(--err);font-size:.76rem;text-align:center;margin-top:6px;font-weight:600">${x(G.parentErr)}</div>`:""}
      </div>
      <button class="btn b-p" style="width:100%;padding:13px;font-size:.95rem" onclick="doPS(document.getElementById('pIdI').value)">🔍 عرض حالة الطالب</button>
      ${G.parentRes?pres(G.parentRes):""}
      <button class="back-btn" onclick="goto('landing')">→ العودة للصفحة الرئيسية</button>
      ${G.impStack.length>0?`<button class="btn b-o b-s" style="width:100%;margin-top:8px" onclick="stopImp()">← عودة للوحة التحكم</button>`:""}
    </div>`;
}
function doPS(v){
  v=(v||"").trim();
  if(!v){G.parentErr="الرجاء إدخال رقم هوية الطالب";render();return;}
  if(!/^\d{10,}$/.test(v)){G.parentErr="يجب أن يكون 10 أرقام على الأقل";render();return;}
  const s=STUS.find(x=>x.id===v);
  if(!s){G.parentErr="لم يتم العثور على طالب بهذا الرقم";G.parentRes=null;render();return;}
  G.parentErr="";G.parentRes=s;render();
}
function pres(s){
  const recs=RECS[s.id]||[];
  const pc=s.att>=90?"var(--ok)":s.att>=75?"var(--warn)":"var(--err)";
  const msgs=parentMsgs(s.id);
  const unread=parentUnread(s.id);
  const pEmail=parentEmail(s.id);
  const openMsgId=G.parentOpenMsgId||null;
  const openMsg=openMsgId?msgs.find(m=>m.id===openMsgId):null;
  if(openMsg&&!(openMsg.readBy||[]).includes(pEmail)) openMsg.readBy.push(pEmail);
  // sender label helper
  const senderLabel=email=>{const u=USERS[email];if(!u)return email;return u.name+" ("+({superadmin:"مسؤول عام",schooladmin:"مدير مدرسة",teacher:"معلم"}[u.role]||"")+")"};

  return `<div class="res-box">
    <div class="res-name">${x(s.name)}</div>
    <div class="res-meta">الفصل: ${s.cls} — ${x(s.grade)}</div>
    <div class="res-stats">
      <div class="rs"><div class="rsv" style="color:${pc}">${s.att}%</div><div class="rsl">نسبة الحضور</div></div>
      <div class="rs"><div class="rsv" style="color:${s.abs>=10?"var(--err)":"var(--warn)"}">${s.abs}</div><div class="rsl">أيام الغياب</div></div>
      <div class="rs"><div class="rsv" style="font-size:1rem">${sem(s.status)}</div><div class="rsl">آخر حالة</div></div>
    </div>
    ${pb(s.att)}
    ${s.badges.length?`<div style="margin:10px 0">${s.badges.map(b=>`<span class="bchip">🏅 ${x(b)}</span>`).join("")}</div>`:""}
    ${s.abs>=10?`<div class="al al-d" style="margin:10px 0"><span>⚠️</span><div class="al-text"><strong>تنبيه: غياب مفرط — يرجى التواصل مع المدرسة</strong></div></div>`:""}
    <div style="font-size:.78rem;font-weight:700;color:var(--text2);margin-bottom:8px">📅 آخر السجلات</div>
    <div class="rlist">${recs.length?recs.map(r=>`<div class="ritem"><div class="rdate">${r.d}</div><span class="sb ${scls(r.s)}">${sem(r.s)} ${x(r.s)}</span></div>`).join(""):"<div style='text-align:center;color:var(--text3);font-size:.8rem;padding:8px'>لا توجد سجلات</div>"}</div>

    <!-- ── Parent Inbox ── -->
    <div class="pinbox-wrap">
      <div class="pinbox-head">
        <div class="pinbox-title">
          📬 رسائل المدرسة
          ${unread>0?`<span class="pmsg-badge">${unread}</span>`:""}
        </div>
      </div>
      ${msgs.length===0?`<div style="text-align:center;padding:18px;color:var(--text3);font-size:.8rem;background:#f8f9ff;border-radius:10px">📭 لا توجد رسائل بعد</div>`:""}
      ${msgs.map(m=>{
        const isUnread=!(m.readBy||[]).includes(pEmail);
        const isOpen=openMsgId===m.id;
        return `<div class="pmsg-item ${isUnread?"unread":""}" onclick="parentOpenMsg('${m.id}','${s.id}')">
          <div class="pmsg-sender">🏫 ${x(senderLabel(m.fromId))}</div>
          ${m.subject?`<div class="pmsg-subj">${x(m.subject)}</div>`:""}
          ${isOpen?`<div class="pmsg-detail-body" style="margin-top:8px;font-size:.82rem;color:var(--text);line-height:1.7;white-space:pre-wrap">${x(m.body)}</div>`:`<div class="pmsg-preview">${x(m.body)}</div>`}
          <div class="pmsg-time">⏰ ${fmtTimeFull(m.time)}</div>
        </div>`;
      }).join("")}
    </div>
  </div>`;
}

function parentOpenMsg(msgId, stuId){
  G.parentOpenMsgId = G.parentOpenMsgId===msgId ? null : msgId;
  const pEmail=parentEmail(stuId);
  const m=MSGS.find(z=>z.id===msgId);
  if(m&&!(m.readBy||[]).includes(pEmail)){
    if(!m.readBy) m.readBy=[];
    m.readBy.push(pEmail);
    dbSave();
  }
  // Re-render whichever portal is active
  const elOld=document.getElementById("sParent");
  if(elOld&&!elOld.classList.contains('H')) rp(elOld);
  const elNew=document.getElementById("sParentPortal");
  if(elNew&&!elNew.classList.contains('H')) rParentPortal(elNew);
}

/* ══════════════════════════════════════════════════
   DASHBOARD – الهيكل يُبنى مرة واحدة فقط، المحتوى يتغير
   ══════════════════════════════════════════════════ */

/* nav data – مشترك بين rd() و setpg() */


/* ══ 5. NAVIGATION & LAYOUT ══════════════════════════════ */

function _getNav(u){
  const maps={
    superadmin:[
      {id:"dashboard",ic:"📊",l:"لوحة التحكم"},
      {id:"schools",  ic:"🏫",l:"المدارس"},
      {id:"reports",  ic:"📈",l:"التقارير"},
      {id:"users",    ic:"👥",l:"المستخدمون"},
      {id:"messages", ic:"💬",l:"الرسائل",bdg:()=>msgUnread(u.email)},
      {id:"profile",  ic:"👤",l:"حسابي"},
    ],
    schooladmin:[
      {id:"dashboard",       ic:"📊",l:"لوحة التحكم"},
      {id:"students",        ic:"🎒",l:"الطلاب"},
      {id:"teachers",        ic:"👩‍🏫",l:"المعلمون"},
      {id:"admin-attendance",ic:"📝",l:"تسجيل الحضور"},
      {id:"qr-scanner",      ic:"📷",l:"مسح QR"},
      {id:"calendar",        ic:"📅",l:"التقويم"},
      {id:"analytics",       ic:"📈",l:"التحليلات"},
      {id:"schedule",        ic:"🗓️",l:"الجدول الدراسي"},
      {id:"reports",         ic:"📊",l:"التقارير وسجل الغياب"},
      {id:"alerts",          ic:"🔔",l:"التنبيهات",bdg:()=>{const s=SCHOOLS.find(z=>z.id===u.sId)||SCHOOLS[0];return STUS.filter(z=>z.abs>=(s?.absThreshold||10)).length||0;}},
      {id:"messages",        ic:"💬",l:"الرسائل",bdg:()=>msgUnread(u.email)},
      {id:"school-settings", ic:"⚙️",l:"إعدادات المدرسة"},
      {id:"profile",         ic:"👤",l:"حسابي"},
    ],
    teacher:[
      {id:"dashboard",      ic:"📊",l:"لوحة التحكم"},
      {id:"take-attendance",ic:"✅",l:"تسجيل الحضور"},
      {id:"qr-scanner",     ic:"📷",l:"مسح QR"},
      {id:"schedule",       ic:"🗓️",l:"جدولي"},
      {id:"calendar",       ic:"📅",l:"التقويم"},
      {id:"history",        ic:"📋",l:"سجل الحصص"},
      {id:"badges",         ic:"🏅",l:"الشارات"},
      {id:"messages",       ic:"💬",l:"الرسائل",bdg:()=>msgUnread(u.email)},
      {id:"profile",        ic:"👤",l:"حسابي"},
    ]
  };
  return maps[u.role]||[];
}

/* ── togSB: فتح / إغلاق الشريط الجانبي ── */
function togSB(force){
  const sb=document.getElementById("mainSB");
  const ov=document.getElementById("sbOv");
  if(!sb||!ov) return;
  const willOpen = (typeof force==="boolean") ? force : !sb.classList.contains("sb-open");
  sb.classList.toggle("sb-open", willOpen);
  ov.classList.toggle("on",      willOpen);
  /* منع تمرير الخلفية عند فتح القائمة */
  document.body.style.overflow = willOpen ? "hidden" : "";
}

/* ── rd: يبني الهيكل كاملاً (يُستدعى مرة واحدة عند تسجيل الدخول) ── */
function rd(el){
  const u=G.user;
  const isImp=G.impStack.length>0;
  const nav=_getNav(u);
  const rlbl={superadmin:"المسؤول العام",schooladmin:"مدير المدرسة",teacher:"معلم"}[u.role]||"";
  const rico={superadmin:"🎓",schooladmin:"🏫",teacher:"👩‍🏫"}[u.role]||"🎓";
  const plbl=nav.find(n=>n.id===G.pg)?.l||"لوحة التحكم";

  el.innerHTML=`
    ${isImp?`<div class="imp-bar" id="impBar" style="justify-content:space-between;background:var(--warn);color:#fff;padding:12px 16px;">
      <span>👁️ وضع المعاينة: <strong>${u.role==="schooladmin"?"مدير مدرسة":"معلم"}</strong> — ${x(u.name||u.sName)}</span>
      <div class="flex" style="gap:12px">
        <span style="opacity:.9;font-size:.8rem">حسابك الأصلي: ${x(G.impStack[G.impStack.length-1]?.name||"")}</span>
        <button class="btn b-s" style="background:#fff;color:var(--warn);font-weight:bold;border-radius:20px;padding:6px 14px;" onclick="stopImp()">← العودة لحساب المدير</button>
      </div>
    </div>`:""}

    <!-- Overlay (يُغلق الشريط عند النقر خارجه) -->
    <div id="sbOv" class="sb-overlay" onclick="togSB(false)" aria-hidden="true"></div>

    <div class="app">
      <!-- ══ SIDEBAR ══ -->
      <nav class="sidebar" id="mainSB" aria-label="القائمة الرئيسية">
        <div class="sb-logo">
          <div class="sb-icon">${rico}</div>
          <div class="sb-name">${x(u.sName||"نظام الحضور")}</div>
          <div class="sb-role">${rlbl}</div>
        </div>

        <div class="sb-nav" id="sbNav">
          ${nav.map(n=>{
            const bdg=n.bdg?n.bdg():0;
            return `<button class="nitem${G.pg===n.id?" on":""}" data-pg="${n.id}" onclick="setpg('${n.id}')" aria-current="${G.pg===n.id?'page':'false'}">
              <span class="ni-ic">${n.ic}</span>
              <span class="ni-lbl">${n.l}</span>
              ${bdg?`<span class="nbadge">${bdg}</span>`:""}
            </button>`;
          }).join("")}
        </div>

        <div class="sb-foot">
          <div class="sb-user">${x(u.name)}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 4px 0">
            <span style="font-size:.68rem;color:rgba(255,255,255,.4)">${G.darkMode?"🌙 ليلي":"☀️ نهاري"}</span>
            <button class="dark-toggle" onclick="toggleDarkMode()" title="تبديل المظهر" style="margin:0"></button>
          </div>
        </div>
      </nav>

      <!-- ══ MAIN CONTENT ══ -->
      <div class="mcontent" id="mContent">
        <header class="topbar" id="topBar">
          <div class="tb-left">
            <!-- زر القائمة (يظهر على الموبايل فقط) -->
            <button class="menu-btn" id="menuBtn" onclick="togSB()" aria-label="فتح القائمة" aria-expanded="false">☰</button>
            <div>
              <div class="tb-title" id="tbTitle">${plbl}</div>
              <div class="tb-bc">${x(u.sName||"المسؤول")}</div>
            </div>
          </div>
          <div class="tb-right">
            <span id="storageBadge" class="storage-badge" style="display:none">💾</span>
            <button class="dark-toggle" onclick="toggleDarkMode()" title="وضع الظلام" aria-label="تبديل المظهر"></button>
            <button class="nbell" onclick="toggleNotifPanel()" title="الإشعارات" aria-label="الإشعارات">
              🔔<span class="notif-count" id="notifCount" style="display:none"></span>
            </button>
            <span class="tb-name">${x(u.name)}</span>
            <div class="tb-av av av36" aria-hidden="true" style="overflow:hidden">${u.avatarImg?`<img src="${u.avatarImg}" style="width:100%;height:100%;object-fit:cover">`:ini(u.name)}</div>
          </div>
        </header>

        <main class="pcontent" id="pBody"></main>
      </div>
    </div>

    <div class="logout-wrap">
      <button class="btn b-d b-s" onclick="doLogout()">⏻ خروج</button>
    </div>`;

  /* تحديث ARIA لزر القائمة */
  _syncMenuBtn();
  /* بناء محتوى الصفحة */
  rpg();
  /* شارة التخزين */
  setTimeout(()=>{
    const b=document.getElementById("storageBadge");
    if(b&&localStorage.getItem(DB_KEY)){
      b.style.display="inline-flex";
      b.innerHTML="💾 محفوظ محلياً";
    }
    refreshNotifBadge();
  },100);
}

/* تحديث ARIA لزر القائمة بناءً على حالة الشريط */
function _syncMenuBtn(){
  const btn=document.getElementById("menuBtn");
  const sb=document.getElementById("mainSB");
  if(btn&&sb) btn.setAttribute("aria-expanded", sb.classList.contains("sb-open")?"true":"false");
}

/* ── setpg: يُغيّر الصفحة دون إعادة بناء الهيكل ── */
function setpg(p){
  if(G.pg==="qr-scanner"&&p!=="qr-scanner") stopQRCamera();
  G.pg=p;

  /* 1. أغلق الشريط على الموبايل */
  togSB(false);

  /* 2. حدّث عناصر nav في الشريط */
  document.querySelectorAll("#sbNav .nitem").forEach(btn=>{
    const pg=btn.dataset.pg;
    const isActive=pg===p;
    btn.classList.toggle("on", isActive);
    btn.setAttribute("aria-current", isActive?"page":"false");
  });

  /* 3. حدّث عنوان الـ topbar */
  const titleEl=document.getElementById("tbTitle");
  if(titleEl&&G.user){
    const nav=_getNav(G.user);
    titleEl.textContent=nav.find(n=>n.id===p)?.l||"";
  }

  /* 4. حدّث الشارات (badges) في nav */
  _updateNavBadges();

  /* 5. أعد بناء محتوى الصفحة فقط */
  rpg();
}
function rpg(){
  const pb=document.getElementById("pBody");if(!pb)return;
  const u=G.user;
  if(u.role==="superadmin")rSuper(pb);
  else if(u.role==="schooladmin")rSchool(pb);
  else if(u.role==="teacher")rTeacher(pb);
}

/* تحديث أرقام الشارات في nav بدون إعادة رسم */
function _updateNavBadges(){
  if(!G.user) return;
  const nav=_getNav(G.user);
  document.querySelectorAll("#sbNav .nitem").forEach(btn=>{
    const pg=btn.dataset.pg;
    const navItem=nav.find(n=>n.id===pg);
    if(!navItem||!navItem.bdg) return;
    const cnt=navItem.bdg();
    let badge=btn.querySelector(".nbadge");
    if(cnt>0){
      if(!badge){badge=document.createElement("span");badge.className="nbadge";btn.appendChild(badge);}
      badge.textContent=cnt;
    } else {
      if(badge) badge.remove();
    }
  });
}

/* ══ 6. SUPER ADMIN PAGES ════════════════════════════════ */

function rSuper(pb){
  const p={dashboard:pgSupHome,schools:pgSupSchools,reports:pgSupReports,users:pgSupUsers,messages:pgMessages,profile:pgUserProfile};
  pb.innerHTML=(p[G.pg]||function(){return`<div class="card"><div class="empty">🔧 قيد التطوير</div></div>`})();
}
function pgSupHome(){
  const tS=SCHOOLS.reduce((s,sc)=>s+sc.stu,0),tT=SCHOOLS.reduce((s,sc)=>s+sc.tea,0);
  const avg=SCHOOLS.length?(SCHOOLS.reduce((s,sc)=>s+sc.att,0)/SCHOOLS.length).toFixed(1):'0';
  return `<div class="sgrid">${sc("🏫","si-b",SCHOOLS.length,"إجمالي المدارس","نشطة","sb-up")}${sc("🎒","si-g",tS.toLocaleString(),"إجمالي الطلاب","↑ 3.2%","sb-up")}${sc("👩‍🏫","si-p",tT,"المعلمون","","sb-up")}${sc("📊","si-y",avg+"%","متوسط الحضور","↑ 0.8%","sb-up")}</div>
    <div class="two">
      <div class="card"><div class="ch"><div class="ct">📊 الحضور الأسبوعي</div></div>${bars([{l:"أحد",v:93,c1:"#3949ab",c2:"#7986cb"},{l:"اثنين",v:91,c1:"#3949ab",c2:"#7986cb"},{l:"ثلاثاء",v:95,c1:"#1565c0",c2:"#42a5f5"},{l:"أربعاء",v:88,c1:"#7b1fa2",c2:"#ba68c8"},{l:"خميس",v:90,c1:"#3949ab",c2:"#7986cb"}])}</div>
      <div class="card"><div class="ch"><div class="ct">🔵 توزيع الحضور</div></div>${pie([{l:"حاضر",v:93,c:"#2e7d32"},{l:"غياب بعذر",v:4,c:"#f57c00"},{l:"بدون عذر",v:2,c:"#c62828"},{l:"متأخر",v:1,c:"#1565c0"}])}</div>
    </div>
    <div class="card"><div class="ch"><div class="ct">المدارس المسجلة</div><button class="btn b-g b-s" onclick="setpg('schools')">+ إضافة</button></div>
      <div class="th">← اسحب لرؤية المزيد →</div>
      <div class="tw"><table><thead><tr><th>المدرسة</th><th>المدير</th><th>الطلاب</th><th>الحضور</th><th>الحالة</th><th>إجراءات</th></tr></thead>
      <tbody>${SCHOOLS.map(s=>`<tr>
        <td><div class="flex"><span style="font-size:1.3rem">${s.logo}</span><div><div class="cp">${x(s.name)}</div><div class="cs">${s.id}</div></div></div></td>
        <td>${x(s.admin)}</td><td><strong>${s.stu}</strong></td>
        <td><div class="flex">${pb(s.att)}<strong style="font-size:.76rem;color:${s.att>=90?"var(--ok)":"var(--warn)"};white-space:nowrap">${s.att}%</strong></div></td>
        <td><span class="sb sb-ac">✅ نشطة</span></td>
        <td><div class="bgrp"><button class="btn b-o b-xs" onclick="doImp('${x(s.email)}','${x(s.name)}','${x(s.id)}')">👁️ تنكر</button><button class="btn b-p b-xs" onclick="openEditSchModal('${s.id}')">✏️</button><button class="btn b-d b-xs" onclick="deleteSch('${s.id}')">🗑️</button></div></td>
      </tr>`).join("")}</tbody></table></div></div>`;
}
function pgSupSchools(){
  const editSch=G.editSchId?SCHOOLS.find(s=>s.id===G.editSchId):null;
  return `<div class="flex-b" style="margin-bottom:16px;flex-wrap:wrap;gap:10px">
    <div class="sbar" style="flex:1;min-width:180px;max-width:300px"><span>🔍</span><input id="schSearchQ" placeholder="بحث بالاسم..." value="${x(G.schQ)}" oninput="G.schQ=this.value;setpg('schools')"></div>
    <button class="btn b-p b-s" onclick="openAddSchModal()">+ إضافة مدرسة</button>
  </div>
  <div class="sgrid2">${SCHOOLS.filter(s=>!G.schQ||s.name.includes(G.schQ)||s.id.includes(G.schQ)||s.admin.includes(G.schQ)).map(s=>`<div class="card" style="margin:0">
    <div class="flex-b" style="margin-bottom:12px">
      <div class="flex">
        <div style="font-size:1.7rem;width:44px;height:44px;background:var(--bg2);border-radius:11px;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0">
            ${s.logoImg?`<img src="${s.logoImg}" style="width:100%;height:100%;object-fit:cover;border-radius:9px">`:`<span>${s.logo||'🏫'}</span>`}
          </div>
        <div><div class="cp">${x(s.name)}</div><div class="cs">${s.id}</div></div>
      </div>
      <span class="sb sb-ac">نشطة</span>
    </div>
    <div style="font-size:.78rem;color:var(--text2);display:flex;flex-direction:column;gap:4px;margin-bottom:13px">
      <div>👤 <strong>${x(s.admin)}</strong> — ${x(s.adminId)}</div>
      <div>📍 ${x(s.addr)}</div>
      <div>📧 ${x(s.email)}</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:7px;margin-bottom:13px">
      ${[{l:"طلاب",v:s.stu,i:"🎒"},{l:"معلمون",v:s.tea,i:"👩‍🏫"},{l:"حضور",v:(()=>{const clss=(s.classes||[]);const stuList=clss.length?STUS.filter(z=>clss.includes(z.cls)):STUS;return stuList.length?Math.round(stuList.reduce((a,z)=>a+z.att,0)/stuList.length)+"%" :s.att+"%";})(),i:"📊"}].map(r=>`
        <div style="background:var(--bg);border-radius:9px;padding:7px;text-align:center">
          <div>${r.i}</div>
          <div style="font-weight:800;font-size:.92rem;color:var(--royal)">${r.v}</div>
          <div style="font-size:.62rem;color:var(--text3)">${r.l}</div>
        </div>`).join("")}
    </div>
    <div class="bgrp">
      <button class="btn b-g b-s" style="flex:1" onclick="doImp('${x(s.email)}','${x(s.name)}','${x(s.id)}')">👁️ دخول كمدير</button>
      <button class="btn b-o b-s" onclick="openEditSchModal('${s.id}')">✏️ تعديل</button>
      <button class="btn b-d b-s" onclick="deleteSch('${s.id}')">🗑️ حذف</button>
    </div>
  </div>`).join("")}</div>

  <!-- Add School Modal -->
  <div id="addSchM" class="mo H" onclick="if(event.target===this)hideM('addSchM')"><div class="mo-box">
    <div class="mo-drag"></div>
    <div class="mo-title">➕ إضافة مدرسة جديدة <button class="mo-close" onclick="hideM('addSchM')">✕</button></div>
    <div class="frow">
      <div class="ff"><label class="fl">اسم المدرسة *</label><input class="fi" id="sN" placeholder="مدرسة النور"><div class="fe" id="sNe"></div></div>
      <div class="ff"><label class="fl">اسم المدير *</label><input class="fi" id="sA"><div class="fe" id="sAe"></div></div>
    </div>
    <div class="ff"><label class="fl">رقم الهوية * (10 أرقام+)</label><input class="fi" id="sAid" style="direction:ltr;text-align:left" placeholder="1234567890"><div class="fe" id="sAide"></div></div>
    <div class="ff"><label class="fl">العنوان *</label><input class="fi" id="sAd"><div class="fe" id="sAde"></div></div>
    <div class="ff"><label class="fl">رقم الهوية / المعرّف *</label><input class="fi" id="sEm" style="direction:ltr;text-align:left" placeholder="admin@school.com"><div class="fe" id="sEme"></div></div>
    <div class="bgrp" style="margin-top:8px"><button class="btn b-p" style="flex:1" onclick="saveSch()">💾 حفظ</button><button class="btn b-o" onclick="hideM('addSchM')">إلغاء</button></div>
  </div></div>

  <!-- Edit School Modal -->
  <div id="editSchM" class="mo H" onclick="if(event.target===this){G.editSchId=null;hideM('editSchM')}"><div class="mo-box">
    <div class="mo-drag"></div>
    <div class="mo-title">✏️ تعديل بيانات المدرسة <button class="mo-close" onclick="G.editSchId=null;hideM('editSchM')">✕</button></div>
    ${editSch?`
    <div style="background:var(--bg2);border-radius:9px;padding:9px 13px;margin-bottom:14px;font-size:.78rem;color:var(--text2)">
      🆔 رقم المدرسة: <strong>${editSch.id}</strong>
    </div>
    <div class="frow">
      <div class="ff"><label class="fl">اسم المدرسة *</label><input class="fi" id="eSchN" value="${x(editSch.name)}"><div class="fe" id="eSchNe"></div></div>
      <div class="ff"><label class="fl">اسم المدير *</label><input class="fi" id="eSchA" value="${x(editSch.admin)}"><div class="fe" id="eSchAe"></div></div>
    </div>
    <div class="ff"><label class="fl">رقم هوية المدير *</label><input class="fi" id="eSchAid" style="direction:ltr;text-align:left" value="${x(editSch.adminId)}"><div class="fe" id="eSchAide"></div></div>
    <div class="ff"><label class="fl">العنوان *</label><input class="fi" id="eSchAd" value="${x(editSch.addr)}"><div class="fe" id="eSchAde"></div></div>
    <div class="ff"><label class="fl">رقم الهوية / المعرّف *</label><input class="fi" id="eSchEm" style="direction:ltr;text-align:left" value="${x(editSch.email)}"><div class="fe" id="eSchEme"></div></div>
    <div class="ff"><label class="fl">إعادة تعيين كلمة المرور للمدير (6+ أحرف)</label><input class="fi" id="eSchPw" type="password" placeholder="اتركه فارغاً لعدم التغيير"><div class="fe" id="eSchPwe"></div></div>

    <div class="ff">
      <label class="fl">شعار المدرسة</label>
      <div style="display:flex;flex-direction:column;gap:10px;margin-top:6px">
        <!-- Current logo preview -->
        <div style="display:flex;align-items:center;gap:12px;padding:12px;background:var(--bg);border-radius:10px;border:1px solid var(--border)">
          <div id="schLogoPreview" style="width:64px;height:64px;border-radius:13px;display:flex;align-items:center;justify-content:center;font-size:2rem;background:var(--bg2);overflow:hidden;flex-shrink:0">
            ${editSch.logoImg?`<img src="${editSch.logoImg}" style="width:100%;height:100%;object-fit:cover">`:(editSch.logo||'🏫')}
          </div>
          <div style="flex:1;min-width:0">
            <div style="font-size:.78rem;font-weight:700;color:var(--text2);margin-bottom:5px">رفع صورة شعار</div>
            <input type="file" id="schLogoFile" accept="image/*" style="display:none" onchange="previewSchLogo(this,'${editSch.id}')">
            <div style="display:flex;gap:7px;flex-wrap:wrap">
              <button type="button" class="btn b-p b-s" onclick="document.getElementById('schLogoFile').click()">📤 رفع صورة</button>
              ${editSch.logoImg?`<button type="button" class="btn b-d b-s" onclick="removeSchLogo('${editSch.id}')">🗑️ حذف</button>`:''}
            </div>
            <div style="font-size:.68rem;color:var(--text3);margin-top:4px">PNG، JPG، SVG — بحد أقصى 500KB</div>
          </div>
        </div>
        <!-- Emoji fallback -->
        <div>
          <div style="font-size:.74rem;font-weight:600;color:var(--text3);margin-bottom:6px">أو اختر إيموجي:</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${["🏫","🎓","📚","🏛️","🎒","🌟","⭐","🏆","🌙","🌿"].map(e=>`
              <button type="button" onclick="updateSchLogo('${editSch.id}','${e}')"
                style="width:40px;height:40px;border-radius:9px;border:2px solid ${editSch.logo===e&&!editSch.logoImg?"var(--royal)":"var(--border2)"};
                background:${editSch.logo===e&&!editSch.logoImg?"var(--bg2)":"var(--card-bg)"};font-size:1.3rem;cursor:pointer;transition:all .15s">${e}</button>
            `).join("")}
          </div>
        </div>
      </div>
    </div>
    <div class="bgrp" style="margin-top:12px">
      <button class="btn b-p" style="flex:1" onclick="saveEditSch('${editSch.id}')">💾 حفظ التعديلات</button>
      <button class="btn b-o" onclick="G.editSchId=null;hideM('editSchM')">إلغاء</button>
    </div>
    `:`<div class="empty">لم يتم تحديد مدرسة</div>`}
  </div></div>



`;
}


function openEditUser(id){
  const u = USERS[id];
  if(!u) return;
  document.getElementById('euOldId').value = id;
  document.getElementById('euName').value = u.name || '';
  document.getElementById('euRole').value = u.role || 'teacher';
  document.getElementById('euNewId').value = id;
  document.getElementById('euPw').value = '';
  document.getElementById('euPwE').textContent = '';
  document.getElementById('euNameE').textContent = '';
  document.getElementById('euNewIdE').textContent = '';
  showM('editUserM');
}
function saveEditUser(){
  const oldId = document.getElementById('euOldId').value;
  const newId = (document.getElementById('euNewId').value||'').trim();
  const name = (document.getElementById('euName').value||'').trim();
  const role = document.getElementById('euRole').value;
  const pw = document.getElementById('euPw').value;
  const pwE = document.getElementById('euPwE');
  const nameE = document.getElementById('euNameE');
  const idE = document.getElementById('euNewIdE');

  if(!USERS[oldId]) return;

  let ok = true;
  if(!name){ if(nameE) nameE.textContent='مطلوب'; ok = false; } else { if(nameE) nameE.textContent=''; }

  if(!newId || !/^\d+$/.test(newId)){
    if(idE) idE.textContent='معرف غير صحيح، أرقام فقط'; ok = false;
  } else if(newId !== oldId && USERS[newId]){
    if(idE) idE.textContent='المعرّف مسجل مسبقاً'; ok = false;
  } else {
    if(idE) idE.textContent='';
  }
  if(pw && pw.length<6){
    if(pwE) pwE.textContent='6 أحرف على الأقل'; ok = false;
  } else {
    if(pwE) pwE.textContent='';
  }

  if(!ok) return;

  const userData = {...USERS[oldId]};
  userData.name = name;
  userData.role = role;
  if(pw) userData.pw = pw; 
  if(newId !== oldId) { USERS[newId] = userData; delete USERS[oldId]; }
  else { USERS[oldId] = userData; }

  dbSave();
  hideM('editUserM');
  setpg('users');
  showToast('✅ تم تحديث بيانات المستخدم بنجاح','t-ok');
}

function deleteUser(id) {
  const u = USERS[id];
  if(!u) return;

  if(id === G.authEmail) {
    showToast('لا يمكنك حذف حسابك الحالي أثناء تسجيل الدخول', 't-err');
    return;
  }

  showConfirm('هل أنت متأكد من حذف المستخدم:\n' + u.name, function() {
    delete USERS[id];
    dbSave();
    setpg('users');
    showToast('🗑️ تم حذف المستخدم: ' + u.name, 't-warn');
  });
}


function saveUser(){
  const name=(document.getElementById('uName')?.value||'').trim();
  const email=(document.getElementById('uEmail')?.value||'').trim();
  const pw=(document.getElementById('uPw')?.value||'').trim();
  const role=document.getElementById('uRole')?.value||'teacher';
  const nameE=document.getElementById('uNameE');
  const emailE=document.getElementById('uEmailE');
  const pwE=document.getElementById('uPwE');
  let ok=true;
  if(!name){if(nameE)nameE.textContent='مطلوب';ok=false;}else{if(nameE)nameE.textContent='';}
  if(!email||!/^\d+$/.test(email)){if(emailE)emailE.textContent='معرف غير صحيح، أرقام فقط';ok=false;}
  else if(USERS[email]){if(emailE)emailE.textContent='المعرّف مسجل مسبقاً';ok=false;}
  else{if(emailE)emailE.textContent='';}
  if(!pw||pw.length<6){if(pwE)pwE.textContent='6 أحرف على الأقل';ok=false;}else{if(pwE)pwE.textContent='';}
  if(!ok) return;
  USERS[email]={pw,role,name,sId:SCHOOLS[0]?.id,sName:SCHOOLS[0]?.name};
  dbSave();hideM('addUserM');setpg('users');
  showToast('✅ تم إضافة المستخدم: '+name,'t-ok');
}
function pgSupReports(){
  // Sort schools
  let repSchools=[...SCHOOLS];
  const threshold=10;
  if(G.repAbs==="has_abs") repRows=repRows.filter(s=>s.abs>0);
  else if(G.repAbs==="high_abs") repRows=repRows.filter(s=>s.abs>=threshold);
  else if(G.repAbs==="perfect") repRows=repRows.filter(s=>s.abs===0);

  if(G.repSortField==="att"){
    repSchools=repSchools.slice().sort((a,b)=>G.repSortDir==="desc"?b.att-a.att:a.att-b.att);
  } else if(G.repSortField==="abs"){
    repSchools=repSchools.slice().sort((a,b)=>G.repSortDir==="desc"?b.stu-a.stu:a.stu-b.stu);
  }

  const arrow=d=>d==="desc"?"↓":"↑";
  const sortTab=(field,dir,label,icon)=>{
    const isActive=G.repSortField===field&&G.repSortDir===dir;
    return `<button onclick="G.repSortField='${field}';G.repSortDir='${dir}';setpg('reports')"
      style="padding:6px 14px;border-radius:20px;font-size:.78rem;font-weight:700;border:none;cursor:pointer;transition:all .18s;
      background:${isActive?'var(--royal)':'#e8eaf6'};color:${isActive?'#fff':'var(--text2)'}">${icon} ${label}</button>`;
  };

  return `<div class="two">
    <div class="card"><div class="ch"><div class="ct">📊 الحضور الشهري</div></div>${bars([{l:"سبتمبر",v:94,c1:"#1565c0",c2:"#42a5f5"},{l:"أكتوبر",v:91,c1:"#3949ab",c2:"#7986cb"},{l:"نوفمبر",v:93,c1:"#6a1b9a",c2:"#ab47bc"},{l:"ديسمبر",v:89,c1:"#4527a0",c2:"#7e57c2"},{l:"يناير",v:95,c1:"#1565c0",c2:"#42a5f5"}])}</div>
    <div class="card"><div class="ch"><div class="ct">🏆 أداء المدارس</div></div>${SCHOOLS.map(s=>`<div style="margin-bottom:11px"><div class="flex-b" style="margin-bottom:4px"><span style="font-size:.8rem;font-weight:600">${s.logo} ${x(s.name)}</span><span style="font-size:.8rem;font-weight:800;color:${s.att>=90?"var(--ok)":"var(--warn)"}">${s.att}%</span></div>${pb(s.att)}</div>`).join("")}</div>
  </div>
  <div class="card">
    <div class="ch" style="flex-wrap:wrap;gap:10px">
      <div class="ct">تقارير الغياب</div>
      <div class="bgrp"><button class="btn b-g b-s" onclick="exportStudentsPDF()">📤 PDF</button><button class="btn b-o b-s" onclick="exportStudentsXLSX()">📊 XLSX</button></div>
    </div>
    <!-- Filter Controls -->
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
      <button class="btn ${G.repAbs==='all'?'b-p':'b-o'} b-s" onclick="G.repAbs='all';setpg('reports')">الكل</button>
      <button class="btn ${G.repAbs==='perfect'?'b-p':'b-o'} b-s" onclick="G.repAbs='perfect';setpg('reports')">حضور 100% 🌟</button>
      <button class="btn ${G.repAbs==='has_abs'?'b-p':'b-o'} b-s" onclick="G.repAbs='has_abs';setpg('reports')">لديهم غياب</button>
      <button class="btn ${G.repAbs==='high_abs'?'b-p':'b-o'} b-s" onclick="G.repAbs='high_abs';setpg('reports')">تجاوزوا الحد ⚠️</button>
    </div>
    <!-- Sort Controls -->
    <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:14px;padding:10px 12px;background:var(--bg);border-radius:10px;border:1px solid #e8eaf6;align-items:center">
      <span style="font-size:.76rem;font-weight:700;color:var(--text3)">ترتيب المدارس:</span>
      ${sortTab("att","desc","الأعلى حضوراً","✅")}
      ${sortTab("att","asc","الأقل حضوراً","⚠️")}
      ${sortTab("abs","desc","الأكثر طلاباً","🎒")}
    </div>
    <div class="th">← اسحب →</div>
    <div class="tw"><table>
      <thead><tr>
        <th>المدرسة</th><th>الطلاب</th><th>غياب اليوم</th>
        <th style="cursor:pointer" onclick="G.repSortField='att';G.repSortDir=G.repSortField==='att'&&G.repSortDir==='desc'?'asc':'desc';setpg('reports')">
          نسبة الحضور ${G.repSortField==="att"?arrow(G.repSortDir):""}
        </th>
      </tr></thead>
      <tbody>${repSchools.map(s=>`<tr>
        <td><strong>${s.logo} ${x(s.name)}</strong></td>
        <td>${s.stu}</td>
        <td style="color:var(--err);font-weight:700">${Math.floor(s.stu*.06)}</td>
        <td><strong style="color:${s.att>=90?"var(--ok)":"var(--warn)"}">${s.att}%</strong></td>
      </tr>`).join("")}</tbody>
    </table></div>
  </div>`;
}
function pgSupUsers(){
  return `<div class="card"><div class="ch"><div class="ct">👥 المستخدمون</div><button class="btn b-p b-s" onclick="showM('addUserM')">+ مستخدم جديد</button></div>
    <div class="th">← اسحب →</div>
    <div class="tw"><table><thead><tr><th>المستخدم</th><th>الدور</th><th>المعرّف</th><th>الحالة</th><th>إجراء</th></tr></thead>
    <tbody>${Object.entries(USERS).map(([em,u],i)=>`<tr>
      <td><div class="flex"><div class="av av36 ${avcl(i)}" style="overflow:hidden">${u.avatarImg?`<img src="${u.avatarImg}" style="width:100%;height:100%;object-fit:cover">`:ini(u.name)}</div><strong style="font-size:.82rem">${x(u.name)}</strong></div></td>
      <td><span class="rtag ${u.role==="superadmin"?"rt-s":u.role==="schooladmin"?"rt-a":"rt-t"}">${u.role==="superadmin"?"مسؤول عام":u.role==="schooladmin"?"مدير":"معلم"}</span></td>
      <td style="direction:ltr;text-align:right;font-size:.72rem">${x(em)}</td>
      <td><span class="sb sb-ac">نشط</span></td>
      <td><div class="bgrp"><button class="btn b-o b-s" onclick="openEditUser(\'${em}\')">✏️ تعديل</button><button class="btn b-d b-s" onclick="deleteUser(\'${em}\')">🗑️ حذف</button></div></td>
    </tr>`).join("")}</tbody></table></div></div>

  <!-- Add User Modal -->
  <div id="addUserM" class="mo H" onclick="if(event.target===this)hideM('addUserM')"><div class="mo-box">
    <div class="mo-drag"></div>
    <div class="mo-title">➕ مستخدم جديد <button class="mo-close" onclick="hideM('addUserM')">✕</button></div>
    <div class="frow">
      <div class="ff"><label class="fl">الاسم الكامل *</label><input class="fi" id="uName"><div class="fe" id="uNameE"></div></div>
      <div class="ff"><label class="fl">الدور</label>
        <select class="fs" id="uRole">
          <option value="schooladmin">مدير مدرسة</option>
          <option value="teacher">معلم</option>
        </select>
      </div>
    </div>
    <div class="ff"><label class="fl">رقم الهوية / المعرّف *</label><input class="fi" id="uEmail" style="direction:ltr;text-align:left"><div class="fe" id="uEmailE"></div></div>
    <div class="ff"><label class="fl">كلمة المرور * (6+ أحرف)</label><input class="fi" id="uPw" type="password"><div class="fe" id="uPwE"></div></div>
    <div class="bgrp" style="margin-top:8px">
      <button class="btn b-p" style="flex:1" onclick="saveUser()">💾 حفظ</button>
      <button class="btn b-o" onclick="hideM('addUserM')">إلغاء</button>
    </div>
  </div></div>

  <!-- Edit User Modal -->
  <div id="editUserM" class="mo H" onclick="if(event.target===this)hideM('editUserM')"><div class="mo-box">
    <div class="mo-drag"></div>
    <div class="mo-title">✏️ تعديل المستخدم <button class="mo-close" onclick="hideM('editUserM')">✕</button></div>
    <input type="hidden" id="euOldId">
    <div class="frow">
      <div class="ff"><label class="fl">الاسم الكامل *</label><input class="fi" id="euName"><div class="fe" id="euNameE"></div></div>
      <div class="ff"><label class="fl">الدور</label>
        <select class="fs" id="euRole">
          <option value="superadmin">مسؤول عام</option>
          <option value="schooladmin">مدير مدرسة</option>
          <option value="teacher">معلم</option>
        </select>
      </div>
    </div>
    <div class="ff"><label class="fl">رقم الهوية / المعرّف *</label><input class="fi" id="euNewId" type="number" style="direction:ltr;text-align:left"><div class="fe" id="euNewIdE"></div></div>
    <div class="ff"><label class="fl">إعادة تعيين كلمة المرور (6+ أحرف)</label><input class="fi" id="euPw" type="password" placeholder="اتركه فارغاً لعدم التغيير"><div class="fe" id="euPwE"></div></div>
    <div class="bgrp" style="margin-top:8px">
      <button class="btn b-p" style="flex:1" onclick="saveEditUser()">💾 حفظ التعديلات</button>
      <button class="btn b-o" onclick="hideM('editUserM')">إلغاء</button>
    </div>
  </div></div>
`;
}

/* ══ 7. SCHOOL ADMIN PAGES ═══════════════════════════════ */


// ── USER PROFILE PAGE (Unified) ──
function pgUserProfile() {
  const u = G.user;
  const myId = Object.keys(USERS).find(id => USERS[id] === u) || G.authEmail; // ID used for login

  const savedMsg = G.profileSaved ? "<div class='al al-i' style='margin-bottom:14px;animation:su .3s ease'><span>✅</span><div class='al-text'><strong>تم حفظ التغييرات بنجاح</strong></div></div>" : "";
  const roleAr = {superadmin:"مسؤول عام", schooladmin:"مدير مدرسة", teacher:"معلم"}[u.role] || "";
  const initial = ini(u.name);

  const avatarHtml = u.avatarImg 
    ? `<img src="${u.avatarImg}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`
    : initial;

  return `
  ${savedMsg}
  <div class="card" style="margin-bottom:16px; max-width: 600px; margin-left: auto; margin-right: auto;">
    <div class="ch"><div class="ct">👤 بيانات الحساب الشخصي</div></div>

    <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px;padding:14px;background:var(--bg);border-radius:12px;position:relative">
      <div id="uAvatarPreview" class="av" style="width:72px;height:72px;font-size:1.5rem;background:linear-gradient(135deg,var(--royal),var(--royal-l));flex-shrink:0;position:relative;overflow:hidden">
        ${avatarHtml}
      </div>
      <div>
        <div style="font-weight:800;font-size:1.1rem;color:var(--royal)">${x(u.name)}</div>
        <div style="font-size:.85rem;color:var(--text3)">${roleAr} ${u.sName ? ' — ' + x(u.sName) : ''}</div>
      </div>

      <div style="position:absolute; left:14px; bottom:14px;">
         <input type="file" id="uAvatarFile" accept="image/*" style="display:none" onchange="previewUserAvatar(this)">
         <button class="btn b-p b-s" onclick="document.getElementById('uAvatarFile').click()">📷 تغيير الصورة</button>
      </div>
    </div>

    <div class="frow">
      <div class="ff"><label class="fl">رقم الهوية / المعرّف (للقراءة فقط)</label><input class="fi" value="${x(myId)}" disabled style="background:var(--bg2);cursor:not-allowed;direction:ltr;text-align:right"></div>
    </div>

    <div class="frow">
      <div class="ff"><label class="fl">الاسم الكامل</label><input class="fi" id="upName" value="${x(u.name)}"></div>
    </div>

    <div class="frow">
      <div class="ff">
        <label class="fl">تغيير كلمة المرور</label>
        <div style="position:relative">
          <input class="fi" id="upPw" type="${G.profileShowPw ? 'text' : 'password'}" placeholder="اتركه فارغاً لعدم التغيير" style="padding-left:44px">
          <button type="button" onclick="G.profileShowPw=!G.profileShowPw;setpg('profile')"
            style="position:absolute;left:12px;top:50%;transform:translateY(-50%);background:none;border:none;font-size:1.1rem;cursor:pointer;color:var(--text3);padding:2px;line-height:1" title="إظهار/إخفاء">
            ${G.profileShowPw ? '🙈' : '👁️'}
          </button>
        </div>
        <div class="fe" id="upPwE"></div>
      </div>
    </div>

    <button class="btn b-p" style="width:100%;margin-top:10px" onclick="saveUserProfile('${myId}')">💾 حفظ التعديلات</button>
  </div>
  `;
}

function previewUserAvatar(input) {
  if(!input.files||!input.files[0]) return;
  const f = input.files[0];
  if(f.size > 2*1024*1024) { showToast('الصورة كبيرة جداً (أقصى حجم 2MB)','t-err'); return; }
  const r = new FileReader();
  r.onload = e => {
    G.tempAvatar = e.target.result;
    document.getElementById('uAvatarPreview').innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
  };
  r.readAsDataURL(f);
}

function saveUserProfile(id) {
  const name = (document.getElementById('upName').value || '').trim();
  const pw = document.getElementById('upPw').value;
  const pwE = document.getElementById('upPwE');

  if(!name) { showToast('الاسم مطلوب','t-err'); return; }

  if(pw && pw.length < 6){
    if(pwE) pwE.textContent = '6 أحرف/أرقام على الأقل';
    return;
  } else if(pwE) {
    pwE.textContent = '';
  }

  const targetUser = USERS[id];
  if(!targetUser) { showToast('خطأ: لم يتم العثور على المستخدم','t-err'); return; }

  targetUser.name = name;
  if(pw) targetUser.pw = pw;
  if(G.tempAvatar) {
    targetUser.avatarImg = G.tempAvatar;
    delete G.tempAvatar;
  }

  G.user.name = name;
  if(targetUser.avatarImg) G.user.avatarImg = targetUser.avatarImg;

  if(G.user.role === 'schooladmin') {
      const sch = SCHOOLS.find(s => s.id === G.user.sId);
      if(sch) sch.admin = name;
  }

  dbSave();
  G.profileSaved = true;
  setpg('profile');
  showToast('✅ تم تحديث الملف الشخصي بنجاح','t-ok');

  setTimeout(()=>{ G.profileSaved=false; setpg('profile'); }, 3000);
}


function rSchool(pb){
  const p={dashboard:pgScHome,students:pgScStus,teachers:pgScTeas,"admin-attendance":pgAdAtt,calendar:pgCalendar,analytics:pgAnalytics,schedule:pgSchedule,"qr-scanner":pgQRScanner,reports:pgScRep,alerts:pgScAlert,messages:pgMessages,"school-settings":pgScSettings,profile:pgUserProfile};
  pb.innerHTML=(p[G.pg]||function(){return`<div class="card"><div class="empty">🔧 قيد التطوير</div></div>`})();
  if(G.pg==="students"){bindStuSearch();checkStuLayout();}
  if(G.pg==="admin-attendance"){bindAtt();}
  if(G.pg==="qr-scanner")setTimeout(initQRCards,100);
}
function pgScHome(){
  const mySchool=SCHOOLS.find(s=>s.id===G.user?.sId)||SCHOOLS[0];
  const classes=(mySchool?.classes&&mySchool.classes.length>0)?mySchool.classes:[...new Set(STUS.map(s=>s.cls))].sort();
  const dashStu = G.dashCls==="all" ? STUS : STUS.filter(s=>s.cls===G.dashCls);
  const absThreshold=mySchool?.absThreshold||10;
  const alS=dashStu.filter(s=>s.abs>=absThreshold);
  const ab=dashStu.filter(s=>s.status!=="حاضر").length;
  return `
    <div class="flex-b" style="margin-bottom:16px;">
      <h2 style="font-size:1.2rem; margin:0;">📊 لوحة القيادة</h2>
      <select onchange="G.dashCls=this.value;setpg('dashboard')" class="btn b-o b-s" style="padding:6px 12px; outline:none;">
         <option value="all">المدرسة بالكامل</option>
         ${classes.map(c=>`<option value="${c}" ${G.dashCls===c?'selected':''}>الفصل ${c}</option>`).join("")}
      </select>
    </div>
    ${alS.length?`<div class="al al-d" style="cursor:pointer" onclick="setpg('alerts')"><span class="al-icon">⚠️</span><div class="al-text"><div class="al-bold">تنبيه: ${alS.length} طلاب بغياب مفرط</div><div style="font-size:.76rem">${alS.map(s=>s.name).join("، ")}</div></div></div>`:""}
    <div class="sgrid">${sc("🎒","si-b",dashStu.length,"إجمالي الطلاب","","sb-up")}${sc("✅","si-g",dashStu.filter(s=>s.status==="حاضر").length,"حاضرون اليوم","","")}${sc("❌","si-r",ab,"غائبون اليوم","","")}${sc("👩‍🏫","si-p",TEAS.length,"المعلمون","","")}</div>
    <div class="two">
      <div class="card"><div class="ch"><div class="ct">📊 حضور هذا الأسبوع</div></div>${(()=>{
      const allDates=[...new Set(Object.values(RECS).flat().map(r=>r.d))].sort((a,b)=>a<b?1:-1);
      const recentDates=allDates.slice(0,5).reverse();
      if(!recentDates.length) return bars([{l:"لا بيانات",v:0,c1:"#ccc",c2:"#eee"}]); return bars(recentDates.map((d,idx)=>{
        let p=0,t=0;
        dashStu.forEach(st=>{ const r=(RECS[st.id]||[]).find(x=>x.d===d); if(r){ t++; if(r.s==='s'||r.s==='l')p++; } });
        let val=t?Math.round((p/t)*100):0;
        return {l:new Date(d).toLocaleDateString("ar",{weekday:"short"}),v:val,c1:["#1565c0","#3949ab","#2e7d32","#7b1fa2","#e65100"][idx%5],c2:["#42a5f5","#7986cb","#66bb6a","#ba68c8","#ffa726"][idx%5]};
      }));
    })()}</div>
      <div class="card"><div class="ch"><div class="ct">🔔 طلاب كثيرو الغياب</div><button class="btn b-s" style="background:none;color:var(--royal-l);border:none" onclick="setpg('alerts')">عرض الكل</button></div>${alS.length===0?`<div class="empty">✅ لا توجد تنبيهات</div>`:alS.map(s=>`<div class="al al-w"><span class="al-icon">⚠️</span><div class="al-text"><div class="al-bold">${x(s.name)}</div><div>غاب ${s.abs} يوماً — ${s.att}%</div></div></div>`).join("")}</div>
    </div>

    <!-- Quick Impersonate Cards -->
    <div class="two" style="margin-bottom:18px">
      <div class="card" style="margin:0;border:2px dashed #c5cae9">
        <div class="ch" style="margin-bottom:10px"><div class="ct" style="font-size:.88rem">👩‍🏫 دخول كمعلم</div></div>
        <div style="font-size:.78rem;color:var(--text3);margin-bottom:12px">اختر معلماً لمعاينة لوحة التحكم من منظوره</div>
        <div style="display:flex;flex-direction:column;gap:7px;max-height:200px;overflow-y:auto">
          ${TEAS.map(t=>`<button class="btn b-o b-s" style="justify-content:flex-start;gap:9px" onclick="doImpTeacher('${t.id}')">
            <div class="av av36 av-g" style="font-size:.7rem;flex-shrink:0">${ini(t.name)}</div>
            <div style="text-align:right"><div style="font-weight:700;font-size:.82rem">${x(t.name)}</div><div style="font-size:.68rem;color:var(--text3)">${x(t.sub)}</div></div>
          </button>`).join("")}
        </div>
      </div>
      <div class="card" style="margin:0;border:2px dashed #c5cae9">
        <div class="ch" style="margin-bottom:10px"><div class="ct" style="font-size:.88rem">🎒 دخول كطالب (ولي أمر)</div></div>
        <div style="font-size:.78rem;color:var(--text3);margin-bottom:12px">اختر طالباً لمعاينة بوابة ولي الأمر</div>
        <div style="display:flex;flex-direction:column;gap:7px;max-height:200px;overflow-y:auto">
          ${STUS.map(s=>`<button class="btn b-o b-s" style="justify-content:flex-start;gap:9px;width:100%" onclick="doImpStudent('${s.id}')">
            <div class="av av36 av-b" style="font-size:.7rem;flex-shrink:0">${ini(s.name)}</div>
            <div style="text-align:right;flex:1;min-width:0"><div style="font-weight:700;font-size:.82rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${x(s.name)}</div><div style="font-size:.68rem;color:var(--text3)">الفصل ${s.cls}</div></div>
          </button>`).join("")}
        </div>
      </div>
    </div>

    <div class="card"><div class="ch"><div class="ct">👥 حالة الطلاب اليوم</div><button class="btn b-s" style="background:none;color:var(--royal-l);border:none" onclick="setpg('students')">عرض الكل</button></div>
      <div class="th">← اسحب →</div>
      <div class="tw"><table><thead><tr><th>الطالب</th><th>الفصل</th><th>الحضور</th><th>الحالة</th><th>إجراء</th></tr></thead>
      <tbody>${dashStu.slice(0,4).map(s=>`<tr>
        <td><div class="flex"><div class="av av36 av-b">${ini(s.name)}</div><div><div class="cp">${x(s.name)}</div><div class="cs">${s.id}</div></div></div></td>
        <td><strong>${s.cls}</strong></td>
        <td><div class="flex">${pb(s.att)}<strong style="font-size:.76rem;white-space:nowrap">${s.att}%</strong></div></td>
        <td><span class="sb ${scls(s.status)}">${sem(s.status)} ${x(s.status)}</span></td>
      </tr>`).join("")}</tbody></table></div></div>`;
}
function pgScStus(){
  const mySchool=SCHOOLS.find(s=>s.id===G.user.sId)||SCHOOLS[0];
  const classes=(mySchool?.classes&&mySchool.classes.length>0)?mySchool.classes:[...new Set(STUS.map(s=>s.cls))].sort();
  const fl=STUS.filter(s=>{
    const matchQ = !G.stuQ||s.name.includes(G.stuQ)||s.id.includes(G.stuQ);
    const matchCls = G.stuCls==="all"||s.cls===G.stuCls;
    return matchQ && matchCls;
  }).sort((a,b)=>{ if(a.cls!==b.cls) return a.cls.localeCompare(b.cls); return a.name.localeCompare(b.name); });

  const editStu=G.editStuId?STUS.find(s=>s.id===G.editStuId):null;
  return `<div class="flex-b" style="margin-bottom:14px">
    <div class="sbar" style="flex:1;max-width:350px;display:flex;gap:8px;align-items:center;">
    <span>🔍</span><input id="stQ" placeholder="بحث بالاسم أو الهوية..." value="${x(G.stuQ)}" oninput="G.stuQ=this.value;setpg('students')" style="flex:1;border:none;outline:none;background:transparent;">
    <select onchange="G.stuCls=this.value;setpg('students')" style="border:none;background:transparent;font-weight:bold;color:var(--royal);cursor:pointer;outline:none;">
      <option value="all">الكل</option>
      ${classes.map(c=>`<option value="${c}" ${G.stuCls===c?'selected':''}>${c}</option>`).join('')}
    </select>
  </div>
    <div class="bgrp"><button class="btn b-g b-s" onclick="openImportModal()">📥 استيراد</button><button class="btn b-p b-s" onclick="showM('addStuM')">+ طالب جديد</button></div>
  
    </div>
  </div>

  <!-- SAFE BULK ACTIONS BAR -->
  <div class="card" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px">
    <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
      <input type="checkbox" id="bStuAll" style="width:16px;height:16px" onchange="toggleAllStus(this)">
      <strong>تحديد الكل</strong>
    </label>
    <span class="cs" style="border-right:1px solid #e0e0e0;padding-right:10px">المحدد: <strong style="color:var(--royal)" id="bStuCount">0</strong></span>

    <div id="bStuActs" style="display:flex;gap:8px;opacity:0.5;pointer-events:none">
      <button class="btn b-o b-s" onclick="clearStuSel()">إلغاء التحديد</button>
      <button class="btn b-d b-s" onclick="bulkDelStus()">🗑️ حذف المحدد</button>
      <button class="btn b-p b-s" onclick="bulkResetStuPins()">🔐 توحيد كلمة المرور</button>
    </div>
  </div>

  <!-- Cards (mobile) -->
  <div class="sgrid2" id="stuCards">${fl.map(s=>`<div class="card" style="margin:0">
    <div class="flex-b" style="margin-bottom:11px"><div class="flex"><input type="checkbox" class="cb-stu" data-id="${s.id}" style="width:18px;height:18px;margin-left:8px" onchange="toggleOneStu(this, '${s.id}')"><div class="av av44 av-b">${ini(s.name)}</div><div><div class="cp">${x(s.name)}</div><div class="cs">${s.id}</div></div></div><span class="sb ${scls(s.status)}">${sem(s.status)} ${x(s.status)}</span></div>
    <div style="font-size:.77rem;color:var(--text2);display:flex;flex-direction:column;gap:4px;margin-bottom:11px"><div>🏫 الفصل: <strong>${s.cls}</strong></div><div>📍 ${x(s.addr)}</div><div class="flex">${pb(s.att)}<strong style="color:${s.att>=90?"var(--ok)":s.att>=75?"var(--warn)":"var(--err)"}">${s.att}%</strong></div><div>❌ غاب: <strong style="color:${s.abs>=10?"var(--err)":"inherit"}">${s.abs} يوم ${s.abs>=10?"⚠️":""}</strong></div></div>
    ${s.badges.length?`<div style="margin-bottom:10px">${s.badges.map(b=>`<span class="bchip">🏅 ${x(b)}</span>`).join("")}</div>`:""}
    <div class="bgrp" style="flex-wrap:wrap;"><button class="btn b-p b-s" style="flex:1;min-width:100px" onclick="doImpStudent('${s.id}')">👁️ دخول كطالب</button><button class="btn b-o b-s" style="flex:1" onclick="openEditStuModal('${s.id}')">✏️ تعديل</button><button class="btn b-d b-s" onclick="deleteStu('${s.id}')">🗑️</button></div>
  </div>`).join("")}</div>
  <!-- Table (desktop) -->
  <div class="card" id="stuTable" style="padding:0;overflow:hidden">
    <div class="th">← اسحب لرؤية المزيد →</div>
    <div class="tw"><table><thead><tr><th style="width:40px"></th><th>الطالب</th><th>الفصل</th><th>العنوان</th><th>الحضور</th><th>الغياب</th><th>آخر حالة</th><th>الشارات</th><th>إجراءات</th></tr></thead>
    <tbody>${fl.map(s=>`<tr>
      <td><input type="checkbox" class="cb-stu" data-id="${s.id}" style="width:16px;height:16px" onchange="toggleOneStu(this, '${s.id}')"></td>
      <td><div class="flex"><div class="av av36 av-b">${ini(s.name)}</div><div><div class="cp">${x(s.name)}</div><div class="cs">${s.id}</div></div></div></td>
      <td><strong>${s.cls}</strong><div class="cs">${x(s.grade)}</div></td>
      <td style="font-size:.78rem">${x(s.addr)}</td>
      <td><div style="display:flex;flex-direction:column;gap:3px">${pb(s.att)}<strong style="font-size:.74rem;color:${s.att>=90?"var(--ok)":s.att>=75?"var(--warn)":"var(--err)"}">${s.att}%</strong></div></td>
      <td><strong style="color:${s.abs>=10?"var(--err)":"inherit"}">${s.abs} ${s.abs>=10?"⚠️":""}</strong></td>
      <td><span class="sb ${scls(s.status)}">${sem(s.status)} ${x(s.status)}</span></td>
      <td>${s.badges.length?s.badges.map(()=>`<span class="bchip">🏅</span>`).join(""):`<span class="cs">—</span>`}</td>
      <td><div class="bgrp"><button class="btn b-p b-xs" onclick="doImpStudent('${s.id}')" title="دخول كطالب">👁️</button><button class="btn b-o b-xs" onclick="openEditStuModal('${s.id}')">✏️</button><button class="btn b-d b-xs" onclick="deleteStu('${s.id}')">🗑️</button></div></td>
    </tr>`).join("")}</tbody></table></div>
  </div>
  <!-- Add Student Modal -->
  <div id="addStuM" class="mo H" onclick="if(event.target===this)hideM('addStuM')"><div class="mo-box">
    <div class="mo-drag"></div>
    <div class="mo-title">إضافة طالب جديد <button class="mo-close" onclick="hideM('addStuM')">✕</button></div>
    <div class="ff"><label class="fl">الاسم الكامل *</label><input class="fi" id="stN"><div class="fe" id="stNe"></div></div>
    <div class="ff"><label class="fl">رقم الهوية * (10 أرقام+ — مفتاح أساسي)</label><input class="fi" id="stId" style="direction:ltr;text-align:left" placeholder="1000000006"><div class="fe" id="stIde"></div></div>
    <div class="frow">
      <div class="ff"><label class="fl">الفصل</label>
        <select class="fs" id="stCl">${(()=>{const mySchool=SCHOOLS.find(s=>s.id===G.user.sId)||SCHOOLS[0];const clsList=(mySchool?.classes&&mySchool.classes.length>0)?mySchool.classes:[...new Set(STUS.map(s=>s.cls))].sort();if(!clsList.length) return '<option value="">لا توجد فصول — أضف من الإعدادات</option>';return clsList.map(c=>`<option value="${c}">${c}</option>`).join("");})()} </select>
      </div>
      <div class="ff"><label class="fl">المرحلة الدراسية</label>
        <select class="fs" id="stGrade">
          ${["الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر","الحادي عشر","الثاني عشر"].map(g=>`<option value="${g}">${g}</option>`).join("")}
        </select>
      </div>
    </div>
    <div class="frow">
      <div class="ff"><label class="fl">العنوان *</label><input class="fi" id="stAd"><div class="fe" id="stAde"></div></div>
      <div class="ff"><label class="fl">رقم الهوية / المعرّف *</label><input class="fi" id="stEm" style="direction:ltr;text-align:left"><div class="fe" id="stEme"></div></div>
    </div>
    <div class="frow">
      <div class="ff"><label class="fl">اسم ولي الأمر</label><input class="fi" id="stPN" placeholder="اختياري"></div>
      <div class="ff"><label class="fl">هاتف ولي الأمر</label><input class="fi" id="stPH" style="direction:ltr;text-align:left" placeholder="05xxxxxxxx"></div>
    </div>
    <div class="bgrp" style="margin-top:8px"><button class="btn b-p" style="flex:1" onclick="saveStu()">💾 حفظ</button><button class="btn b-o" onclick="hideM('addStuM')">إلغاء</button></div>
  </div></div>
  <!-- Import Students Modal -->
  <div id="importStuM" class="mo H" onclick="if(event.target===this){IMPORT_PREVIEW_DATA=[];hideM('importStuM')}"><div class="mo-box" style="max-width:560px">
    <div class="mo-drag"></div>
    <div class="mo-title">📥 استيراد بيانات الطلاب <button class="mo-close" onclick="IMPORT_PREVIEW_DATA=[];hideM('importStuM')">✕</button></div>
    <div class="al al-i" style="margin-bottom:14px"><span>ℹ️</span><div class="al-text">
      يدعم النظام ملفات <strong>Excel (.xlsx)</strong> و <strong>CSV (.csv)</strong><br>
      الأعمدة المطلوبة: <strong>رقم الهوية، الاسم</strong> (باقي الأعمدة اختيارية)
    </div></div>
    <div class="import-zone" onclick="document.getElementById('importFileInput').click()"
      ondragover="event.preventDefault();this.classList.add('drag')"
      ondragleave="this.classList.remove('drag')"
      ondrop="event.preventDefault();this.classList.remove('drag');document.getElementById('importFileInput').files=event.dataTransfer.files;handleImportFile(document.getElementById('importFileInput'))">
      <input type="file" id="importFileInput" accept=".xlsx,.xls,.csv" onchange="handleImportFile(this)">
      <div style="font-size:2rem;margin-bottom:8px">📂</div>
      <div style="font-weight:700;color:var(--royal);margin-bottom:4px">اسحب الملف هنا أو انقر للاختيار</div>
      <div style="font-size:.76rem;color:var(--text3)">Excel (.xlsx) أو CSV</div>
    </div>
    <div id="importPreview" class="import-preview" style="display:${IMPORT_PREVIEW_DATA.length?'block':'none'}"></div>
    <div class="bgrp" style="margin-top:14px">
      <button id="importConfirmBtn" class="btn b-p" style="flex:1;display:${IMPORT_PREVIEW_DATA.length?'flex':'none'}" onclick="confirmImport()">✅ تأكيد الاستيراد</button>
      <button class="btn b-g b-s" onclick="downloadImportTemplate()" title="تنزيل قالب Excel فارغ">📋 تنزيل القالب</button>
      <button class="btn b-o" onclick="IMPORT_PREVIEW_DATA=[];hideM('importStuM')">إلغاء</button>
    </div>
  </div></div>
  <!-- Edit Student Modal -->
  <div id="editStuM" class="mo H" onclick="if(event.target===this){G.editStuId=null;hideM('editStuM')}"><div class="mo-box">
    <div class="mo-drag"></div>
    <div class="mo-title">✏️ تعديل بيانات الطالب <button class="mo-close" onclick="G.editStuId=null;hideM('editStuM')">✕</button></div>
    ${editStu?`
    <div style="background:var(--bg2);border-radius:9px;padding:9px 13px;margin-bottom:14px;font-size:.78rem;color:var(--text2)">🆔 رقم الهوية: <strong>${editStu.id}</strong></div>
    <div class="ff"><label class="fl">الاسم الكامل *</label><input class="fi" id="eStuN" value="${x(editStu.name)}"><div class="fe" id="eStuNe"></div></div>
    <div class="frow">
      <div class="ff"><label class="fl">الفصل</label>
        <select class="fs" id="eStuCl">
          ${(()=>{const mySchool=SCHOOLS.find(s=>s.id===G.user.sId)||SCHOOLS[0];const clsList=(mySchool?.classes&&mySchool.classes.length>0)?mySchool.classes:[...new Set(STUS.map(s=>s.cls))].sort();return clsList.map(c=>`<option value="${c}" ${editStu.cls===c?"selected":""}>${c}</option>`).join("");})()} 
        </select>
      </div>
      <div class="ff"><label class="fl">المرحلة الدراسية</label>
        <select class="fs" id="eStuGrade">
          ${["الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر","الحادي عشر","الثاني عشر"].map(g=>`<option value="${g}" ${editStu.grade===g?"selected":""}>${g}</option>`).join("")}
        </select>
      </div>
    </div>
    <div class="frow">
      <div class="ff"><label class="fl">العنوان *</label><input class="fi" id="eStuAd" value="${x(editStu.addr)}"><div class="fe" id="eStuAde"></div></div>
    </div>
    <div class="ff"><label class="fl">رقم الهوية / المعرّف *</label><input class="fi" id="eStuEm" style="direction:ltr;text-align:left" value="${x(editStu.email)}"><div class="fe" id="eStuEme"></div></div>
    <div class="frow">
      <div class="ff"><label class="fl">اسم ولي الأمر</label><input class="fi" id="eStuPN" value="${x(editStu.parentName||'')}"></div>
      <div class="ff"><label class="fl">هاتف ولي الأمر</label><input class="fi" id="eStuPH" style="direction:ltr;text-align:left" value="${x(editStu.parentPhone||'')}"></div>
    <div class="ff"><label class="fl">إعادة تعيين الرقم السري لولي الأمر (PIN)</label><input class="fi" id="eStuPin" type="text" placeholder="اتركه فارغاً لعدم التغيير"><div class="fe" id="eStuPine"></div></div>

    </div>
    <div class="bgrp" style="margin-top:12px">
      <button class="btn b-p" style="flex:1" onclick="saveEditStu('${editStu.id}')">💾 حفظ التعديلات</button>
      <button class="btn b-o" onclick="G.editStuId=null;hideM('editStuM')">إلغاء</button>
    </div>`:`<div class="empty">لم يتم تحديد طالب</div>`}
  </div></div>`;
}
function bindStuSearch(){
  setTimeout(()=>{
    const i=document.getElementById("stQ");
    if(i){
      let _stqTimer;
      i.addEventListener("input",e=>{
        G.stuQ=e.target.value;
        clearTimeout(_stqTimer);
        _stqTimer=setTimeout(()=>rSchool(document.getElementById("pBody")),200);
      });
    }
  },60);
}
function checkStuLayout(){
  setTimeout(()=>{
    const c=document.getElementById("stuCards"),t=document.getElementById("stuTable");
    if(!c||!t)return;
    const isMob=window.innerWidth<640;
    c.style.display=isMob?"grid":"none";t.style.display=isMob?"none":"block";
  },60);
}
function pgScTeas(){
  const editTea=G.editTeaId?TEAS.find(t=>t.id===G.editTeaId):null;
  const classes=[...new Set(STUS.map(s=>s.cls))].sort();
  return `<div class="ch" style="margin-bottom:14px">
    <div class="ct">👩‍🏫 المعلمون <span style="font-size:.72rem;font-weight:600;color:var(--text3);background:var(--bg2);padding:2px 8px;border-radius:10px;margin-right:6px">${TEAS.length} معلم</span></div>
  </div>
  <div class="flex-b" style="margin-bottom:14px;flex-wrap:wrap;gap:10px">
    <div class="sbar" style="flex:1;min-width:180px;max-width:280px"><span>🔍</span><input id="teaSearchQ" placeholder="بحث بالاسم أو المادة..." value="${x(G.teaQ)}" oninput="G.teaQ=this.value;rSchool(document.getElementById('pBody'))"></div>
    <button class="btn b-p b-s" onclick="showM('addTeaM')">+ معلم جديد</button>
  </div>
  <div class="card" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px">
    <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
      <input type="checkbox" id="bTeaAll" style="width:16px;height:16px" onchange="toggleAllTeas(this)">
      <strong>تحديد الكل</strong>
    </label>
    <span class="cs" style="border-right:1px solid #e0e0e0;padding-right:10px">المحدد: <strong style="color:var(--royal)" id="bTeaCount">0</strong></span>
    <div id="bTeaActs" style="display:flex;gap:8px;opacity:.5;pointer-events:none">
      <button class="btn b-o b-s" onclick="clearTeaSel()">إلغاء التحديد</button>
      <button class="btn b-d b-s" onclick="bulkDelTeas()">🗑 حذف المحدد</button>
      <button class="btn b-p b-s" onclick="bulkResetTeaPws()">🔒 توحيد كلمة المرور</button>
    </div>
  </div>
  <div class="sgrid3">${TEAS.filter(t=>!G.teaQ||t.name.includes(G.teaQ)||t.sub.includes(G.teaQ)).map(t=>`<div class="card" style="margin:0">
    <div class="flex-b" style="margin-bottom:11px"><div class="flex"><input type="checkbox" class="cb-tea" data-id="${t.id}" style="width:18px;height:18px;margin-left:8px;flex-shrink:0" onchange="toggleOneTea(this,'${t.id}')"><div class="av av44 av-g">${ini(t.name)}</div><div><div class="cp">${x(t.name)}</div><div class="cs">${t.id}</div><span class="sb sb-ac" style="margin-top:3px;display:inline-flex">نشط</span></div></div>
    <div style="font-size:.78rem;color:var(--text2);display:flex;flex-direction:column;gap:4px;margin-bottom:12px">
      <div>📚 <strong>${x(t.sub)}</strong></div><div>📧 ${x(t.email)}</div><div>📍 ${x(t.addr)}</div>
      <div>🏫 ${t.classes.length?t.classes.join("، "):"—"}</div>
    </div>
    <div class="bgrp" style="flex-wrap:wrap;"><button class="btn b-p b-s" style="flex:1;min-width:100px" onclick="doImpTeacher('${t.id}')">👁️ دخول كمعلم</button><button class="btn b-o b-s" style="flex:1" onclick="openEditTeaModal('${t.id}')">✏️ تعديل</button><button class="btn b-d b-s" onclick="deleteTea('${t.id}')">🗑️</button></div>
  </div>`).join("")}
  </div>
  <!-- Add Teacher Modal -->
  <div id="addTeaM" class="mo H" onclick="if(event.target===this)hideM('addTeaM')"><div class="mo-box">
    <div class="mo-drag"></div>
    <div class="mo-title">إضافة معلم جديد <button class="mo-close" onclick="hideM('addTeaM')">✕</button></div>
    <div class="ff"><label class="fl">الاسم الكامل *</label><input class="fi" id="tN"><div class="fe" id="tNe"></div></div>
    <div class="ff"><label class="fl">رقم الهوية * (10 أرقام+)</label><input class="fi" id="tId" style="direction:ltr;text-align:left" placeholder="2000000004"><div class="fe" id="tIde"></div></div>
    <div class="frow"><div class="ff"><label class="fl">المادة *</label><input class="fi" id="tSu"><div class="fe" id="tSue"></div></div><div class="ff"><label class="fl">العنوان *</label><input class="fi" id="tAd"><div class="fe" id="tAde"></div></div></div>
    <div class="ff"><label class="fl">رقم الهوية / المعرّف *</label><input class="fi" id="tEm" style="direction:ltr;text-align:left"><div class="fe" id="tEme"></div></div>
    <div class="bgrp" style="margin-top:8px"><button class="btn b-p" style="flex:1" onclick="saveTea()">💾 حفظ</button><button class="btn b-o" onclick="hideM('addTeaM')">إلغاء</button></div>
  </div></div>
  <!-- Edit Teacher Modal -->
  <div id="editTeaM" class="mo H" onclick="if(event.target===this){G.editTeaId=null;hideM('editTeaM')}"><div class="mo-box">
    <div class="mo-drag"></div>
    <div class="mo-title">✏️ تعديل بيانات المعلم <button class="mo-close" onclick="G.editTeaId=null;hideM('editTeaM')">✕</button></div>
    ${editTea?`
    <div style="background:var(--bg2);border-radius:9px;padding:9px 13px;margin-bottom:14px;font-size:.78rem;color:var(--text2)">🆔 رقم الهوية: <strong>${editTea.id}</strong></div>
    <div class="ff"><label class="fl">الاسم الكامل *</label><input class="fi" id="eTeaN" value="${x(editTea.name)}"><div class="fe" id="eTeaNe"></div></div>
    <div class="frow">
      <div class="ff"><label class="fl">المادة *</label><input class="fi" id="eTeaSu" value="${x(editTea.sub)}"><div class="fe" id="eTeaSue"></div></div>
      <div class="ff"><label class="fl">العنوان *</label><input class="fi" id="eTeaAd" value="${x(editTea.addr)}"><div class="fe" id="eTeaAde"></div></div>
    </div>
    <div class="ff"><label class="fl">رقم الهوية / المعرّف *</label><input class="fi" id="eTeaEm" style="direction:ltr;text-align:left" value="${x(editTea.email)}"><div class="fe" id="eTeaEme"></div></div>
    <div class="ff"><label class="fl">إعادة تعيين كلمة المرور (6+ أحرف)</label><input class="fi" id="eTeaPw" type="password" placeholder="اتركه فارغاً لعدم التغيير"><div class="fe" id="eTeaPwe"></div></div>

    <div class="ff">
      <label class="fl">الفصول المسندة</label>
      <div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:6px">
        ${classes.map(c=>`<button onclick="toggleTeaCls('${editTea.id}','${c}')"
          style="padding:5px 14px;border-radius:20px;font-size:.78rem;font-weight:700;border:2px solid ${(editTea.classes||[]).includes(c)?'var(--royal)':'#e0e0e0'};
          background:${(editTea.classes||[]).includes(c)?'var(--bg2)':'#fff'};cursor:pointer;transition:all .15s;color:${(editTea.classes||[]).includes(c)?'var(--royal)':'var(--text2)'}">
          ${(editTea.classes||[]).includes(c)?'✓ ':''} ${c}
        </button>`).join("")}
      </div>
    </div>
    <div class="bgrp" style="margin-top:12px">
      <button class="btn b-p" style="flex:1" onclick="saveEditTea('${editTea.id}')">💾 حفظ التعديلات</button>
      <button class="btn b-o" onclick="G.editTeaId=null;hideM('editTeaM')">إلغاء</button>
    </div>`:`<div class="empty">لم يتم تحديد معلم</div>`}
  </div></div>`;
}
function pgScRepLog(){
  const classes=[...new Set(STUS.map(s=>s.cls))].sort();

  // ── Date-range helper ──
  const allRecDates = Object.values(RECS).flat().map(r => new Date(r.d)).filter(d => !isNaN(d)).sort((a,b) => b - a);
  const today = allRecDates.length ? new Date(allRecDates[0]) : new Date();
  today.setHours(23,59,59,999);

  function periodStart(p){
    const d = new Date(today);
    d.setHours(0,0,0,0);
    if(p==="week")  { d.setDate(d.getDate()-7); return d; }
    if(p==="month") { d.setMonth(d.getMonth()-1); return d; }
    if(p==="3m")    { d.setMonth(d.getMonth()-3); return d; }
    if(p==="9m")    { d.setMonth(d.getMonth()-9); return d; }
    if(p==="12m")   { d.setFullYear(d.getFullYear()-1); return d; }
    return null;
  }
  const parseDate=s=>{ const d=new Date(s); return isNaN(d)?null:d; };

  // ── Build & filter rows ──
  let rows=STUS.flatMap(s=>(RECS[s.id]||[]).map(r=>({...r,sn:s.name,sid:s.id,cl:s.cls,att:s.att,abs:s.abs})));

  // Class filter
  if(G.attLogCls!=="all") rows=rows.filter(r=>r.cl===G.attLogCls);

  // Search filter
  if(G.attLogQ){ const q=G.attLogQ.trim().toLowerCase(); rows=rows.filter(r=>(r.sn&&r.sn.toLowerCase().includes(q))||(r.sid&&r.sid.toString().toLowerCase().includes(q))); }

  // Date-period filter
  if(G.attLogPeriod!=="all" && G.attLogPeriod!=="custom"){
    const start=periodStart(G.attLogPeriod);
    if(start) rows=rows.filter(r=>{ const d=new Date(r.d); return d>=start&&d<=today; });
  }
  if(G.attLogPeriod==="custom"){
    const from=parseDate(G.attLogFrom); const to=parseDate(G.attLogTo); if(to) to.setHours(23,59,59,999);
    if(from) rows=rows.filter(r=>new Date(r.d)>=from);
    if(to)   rows=rows.filter(r=>new Date(r.d)<=to);
  }

  // Type filter
  const attTypeMap = { s: "حاضر", a: "غائب بدون عذر", e: "غائب بعذر", l: "متأخر" };
  if(G.attLogType!=="all"){
    const wanted = attTypeMap[G.attLogType] || G.attLogType;
    rows = rows.filter(r => r.s === wanted || (wanted==="غائب بدون عذر" && r.s==="a") || (wanted==="حاضر" && r.s==="s") || (wanted==="متأخر" && r.s==="l") || (wanted==="غائب بعذر" && r.s==="e"));
  }

  // Sort
  if(G.attLogSort==="most-att") rows=rows.slice().sort((a,b)=>b.att-a.att);
  else if(G.attLogSort==="most-abs") rows=rows.slice().sort((a,b)=>b.abs-a.abs);
  else rows=rows.slice().sort((a,b)=>new Date(b.d)-new Date(a.d)); // newest first by default

  const tabBtn=(val,label,icon)=>`<button onclick="G.attLogSort='${val}';setpg('reports')"
    style="padding:6px 14px;border-radius:20px;font-size:.78rem;font-weight:700;border:none;cursor:pointer;transition:all .18s;
    background:${G.attLogSort===val?'var(--royal)':'var(--bg2)'};color:${G.attLogSort===val?'#fff':'var(--text2)'}">${icon} ${label}</button>`;

  const periodBtn=(val,label)=>`<button onclick="G.attLogPeriod='${val}';setpg('reports')"
    style="padding:5px 12px;border-radius:18px;font-size:.76rem;font-weight:700;border:none;cursor:pointer;transition:all .16s;white-space:nowrap;
    background:${G.attLogPeriod===val?'var(--royal)':'var(--bg2)'};color:${G.attLogPeriod===val?'#fff':'var(--text2)'}">${label}</button>`;

  // Stats summary for filtered rows
  const prCount=rows.filter(r=>r.s==="حاضر").length;
  const abCount=rows.filter(r=>r.s==="غائب بدون عذر").length;
  const exCount=rows.filter(r=>r.s==="غائب بعذر").length;
  const laCount=rows.filter(r=>r.s==="متأخر").length;

  return `<div class="card">
    <div class="ch" style="flex-wrap:wrap;gap:10px">
      <div class="ct">📋 سجل الغياب</div>
      <div class="bgrp">
        <button class="btn b-g b-s" onclick="exportAttendancePDF()">📤 PDF</button>
        <button class="btn b-o b-s" onclick="exportAttendanceXLSX()">📊 XLSX</button>
      </div>
    </div>

    <!-- Period Tabs -->
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;padding:10px 12px;background:var(--bg);border-radius:11px;border:1px solid var(--border)">
      <span style="font-size:.74rem;font-weight:700;color:var(--text3);line-height:28px;flex-shrink:0">📅 الفترة:</span>
      ${periodBtn("all","الكل")}
      ${periodBtn("week","أسبوع")}
      ${periodBtn("month","شهر")}
      ${periodBtn("3m","3 أشهر")}
      ${periodBtn("9m","9 أشهر")}
      ${periodBtn("12m","سنة")}
      ${periodBtn("custom","مخصص 📆")}
    </div>

    <!-- Custom date range -->
    ${G.attLogPeriod==="custom"?`
    <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:12px;padding:12px;background:var(--bg2);border-radius:10px;border:1px solid var(--border);align-items:center">
      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
        <label style="font-size:.76rem;font-weight:700;color:var(--text2)">من:</label>
        <input type="date" class="fi" style="padding:6px 10px;width:auto" value="${x(G.attLogFrom)}"
          onchange="G.attLogFrom=this.value;setpg('reports')">
      </div>
      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
        <label style="font-size:.76rem;font-weight:700;color:var(--text2)">إلى:</label>
        <input type="date" class="fi" style="padding:6px 10px;width:auto" value="${x(G.attLogTo)}"
          onchange="G.attLogTo=this.value;setpg('reports')">
      </div>
      ${G.attLogFrom||G.attLogTo?`<button class="btn b-d b-s" onclick="G.attLogFrom='';G.attLogTo='';setpg('reports')">✕ مسح</button>`:''}
    </div>`:''}

    <!-- Filters Row -->
    <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:12px;padding:12px;background:var(--bg);border-radius:11px">
      <div class="sbar" style="flex:1;min-width:180px;max-width:300px">
        <span>🔍</span>
        <input id="attLogQI" placeholder="بحث بالاسم أو الهوية..." value="${x(G.attLogQ)}"
          oninput="G.attLogQ=this.value;setpg('reports')">
      </div>
      <select style="padding:8px 12px;border-radius:9px;border:1.5px solid var(--border2);font-family:inherit;font-size:.82rem;background:var(--input-bg);color:var(--text);outline:none;cursor:pointer"
        onchange="G.attLogCls=this.value;setpg('reports')">
        <option value="all" ${G.attLogCls==="all"?"selected":""}>📚 جميع الفصول</option>
        ${classes.map(c=>`<option value="${c}" ${G.attLogCls===c?"selected":""}>${c}</option>`).join("")}
      </select>
    </div>

    <!-- Sort Tabs -->
    <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:12px;padding:9px 12px;background:var(--bg2);border-radius:10px;border:1px solid var(--border)">
      <span style="font-size:.74rem;font-weight:700;color:var(--text3);line-height:30px;margin-left:4px">ترتيب:</span>
      ${tabBtn("all","الأحدث","🕐")}
      ${tabBtn("most-att","الأكثر حضوراً","✅")}
      ${tabBtn("most-abs","الأكثر غياباً","❌")}
    </div>

    <!-- Stats summary -->
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">
      <div style="background:var(--bg);border-radius:8px;padding:6px 12px;font-size:.74rem;font-weight:700;color:var(--text2)">
        📊 <strong style="color:var(--royal)">${rows.length}</strong> سجل
        ${G.attLogPeriod!=="all"?`<span style="color:var(--text3);font-weight:500"> — ${G.attLogPeriod==="week"?"آخر أسبوع":G.attLogPeriod==="month"?"آخر شهر":G.attLogPeriod==="3m"?"آخر 3 أشهر":G.attLogPeriod==="9m"?"آخر 9 أشهر":G.attLogPeriod==="12m"?"آخر سنة":"نطاق مخصص"}</span>`:""}
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <span style="background:#e8f5e9;color:#2e7d32;border-radius:7px;padding:4px 9px;font-size:.72rem;font-weight:700">✅ ${prCount}</span>
        <span style="background:#ffebee;color:var(--err);border-radius:7px;padding:4px 9px;font-size:.72rem;font-weight:700">❌ ${abCount}</span>
        <span style="background:#fff3e0;color:var(--warn);border-radius:7px;padding:4px 9px;font-size:.72rem;font-weight:700">📋 ${exCount}</span>
        <span style="background:#e3f2fd;color:#1565c0;border-radius:7px;padding:4px 9px;font-size:.72rem;font-weight:700">⏰ ${laCount}</span>
      </div>
    </div>

    <div class="th">← اسحب لرؤية المزيد →</div>
    <div class="tw"><table>
      <thead><tr><th>الطالب</th><th>رقم الهوية</th><th>الفصل</th><th>التاريخ</th><th>نسبة الحضور</th><th>الحالة</th><th>إجراء</th></tr></thead>
      <tbody>${rows.length===0?`<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--text3)">
        <div style="font-size:1.5rem;margin-bottom:8px">📭</div>
        لا توجد سجلات ${G.attLogPeriod!=="all"?'في هذه الفترة':''}
      </td></tr>`:
        rows.map(r=>`<tr>
          <td><strong>${x(r.sn)}</strong></td>
          <td style="direction:ltr;text-align:right;font-size:.75rem;color:var(--text3)">${r.sid}</td>
          <td><span style="font-weight:700">${r.cl}</span></td>
          <td style="direction:ltr;text-align:right;white-space:nowrap">${r.d}</td>
          <td><div class="flex" style="gap:6px">${pb(r.att)}<strong style="font-size:.74rem;color:${r.att>=90?"var(--ok)":r.att>=75?"var(--warn)":"var(--err)"};white-space:nowrap">${r.att}%</strong></div></td>
          <td><span class="sb ${scls(r.s)}">${sem(r.s)} ${x(r.s)}</span></td>
        </tr>`).join("")}
      </tbody>
    </table></div>
  </div>`;
}
function pgScRep() {
  G.repActiveTab = G.repActiveTab || 'stats';
  return `
    <div style="display:flex; gap:10px; margin-bottom:15px; border-bottom:1px solid var(--border); padding-bottom:10px;">
      <button class="btn ${G.repActiveTab==='stats'?'b-p':'b-o'} b-s" onclick="G.repActiveTab='stats'; setpg('reports')" style="flex:1;">📊 التقارير والإحصائيات</button>
      <button class="btn ${G.repActiveTab==='log'?'b-p':'b-o'} b-s" onclick="G.repActiveTab='log'; setpg('reports')" style="flex:1;">📋 سجل الغياب التفصيلي</button>
    </div>
    ${G.repActiveTab==='stats' ? pgScRepStats() : pgScRepLog()}
  `;
}

function pgScRepStats(){
  const classes=[...new Set(STUS.map(s=>s.cls))].sort();

  // Sort/filter students for report table
  let repRows=[...STUS];
  if(G.repCls!=="all") repRows=repRows.filter(s=>s.cls===G.repCls);
  const threshold=10;
  if(G.repAbs==="has_abs") repRows=repRows.filter(s=>s.abs>0);
  else if(G.repAbs==="high_abs") repRows=repRows.filter(s=>s.abs>=threshold);
  else if(G.repAbs==="perfect") repRows=repRows.filter(s=>s.abs===0);

  if(G.repSortField==="att"){
    repRows=repRows.slice().sort((a,b)=>G.repSortDir==="desc"?b.att-a.att:a.att-b.att);
  } else if(G.repSortField==="abs"){
    repRows=repRows.slice().sort((a,b)=>G.repSortDir==="desc"?b.abs-a.abs:a.abs-b.abs);
  }

  const sortTab=(field,dir,label,icon)=>{
    const isActive=G.repSortField===field&&G.repSortDir===dir;
    return `<button onclick="G.repSortField='${field}';G.repSortDir='${dir}';setpg('reports')"
      style="padding:6px 14px;border-radius:20px;font-size:.78rem;font-weight:700;border:none;cursor:pointer;transition:all .18s;
      background:${isActive?'var(--royal)':'#e8eaf6'};color:${isActive?'#fff':'var(--text2)'}">${icon} ${label}</button>`;
  };

  const arrow=d=>d==="desc"?"↓":"↑";
  const thSort=(field,label)=>{
    const active=G.repSortField===field;
    return `<th style="cursor:pointer;${active?"color:var(--royal-l)":""}" onclick="G.repSortField='${field}';G.repSortDir=G.repSortField==='${field}'&&G.repSortDir==='desc'?'asc':'desc';setpg('reports')">
      ${label}${active?" "+arrow(G.repSortDir):""}
    </th>`;
  };

  return `<div class="two">
    <div class="card"><div class="ch"><div class="ct">📊 الحضور بالفصول</div></div>${bars(Object.keys(repRows.reduce((acc,s)=>{if(!acc[s.cls])acc[s.cls]={s:0,c:0};acc[s.cls].s+=s.att;acc[s.cls].c++;return acc;},{})).map((c,i)=>({l:c,v:Math.round(repRows.reduce((a,s)=>s.cls===c?a+s.att:a,0)/repRows.filter(s=>s.cls===c).length)||0,c1:["#1565c0","#2e7d32","#7b1fa2","#e65100","#3949ab"][i%5],c2:["#42a5f5","#66bb6a","#ba68c8","#ffa726","#7986cb"][i%5]})))}</div>
    <div class="card"><div class="ch"><div class="ct">🔵 توزيع الغياب</div></div>${(()=>{
      let tS=0,tA=0,tE=0,tL=0;
      repRows.forEach(st=>{ (RECS[st.id]||[]).forEach(r=>{ if(r.s==='s')tS++; else if(r.s==='a')tA++; else if(r.s==='e')tE++; else if(r.s==='l')tL++; }); });
      const pd=[];
      if(tS)pd.push({l:"حاضر",v:tS,c:"#2e7d32"});
      if(tE)pd.push({l:"بعذر",v:tE,c:"#f57c00"});
      if(tA)pd.push({l:"بدون عذر",v:tA,c:"#c62828"});
      if(tL)pd.push({l:"متأخر",v:tL,c:"#1565c0"});
      if(!pd.length)pd.push({l:"لا بيانات",v:1,c:"#ccc"});
      return pie(pd);
    })()}</div>
  </div>
  <div class="card">
    <div class="ch" style="flex-wrap:wrap;gap:10px">
      <div class="ct">📋 تقرير الطلاب</div>
      <div class="bgrp"><button class="btn b-g b-s" onclick="exportStudentsPDF()">📤 PDF</button><button class="btn b-o b-s" onclick="exportStudentsXLSX()">📊 XLSX</button></div>
    </div>

    <!-- Sort & Filter Controls -->
    <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px;padding:12px;background:var(--bg);border-radius:12px;align-items:center">
      <span style="font-size:.76rem;font-weight:700;color:var(--text3)">ترتيب:</span>
      ${sortTab("att","desc","الأكثر حضوراً","✅")}
      ${sortTab("abs","desc","الأكثر غياباً","❌")}
      ${sortTab("att","asc","الأقل حضوراً","⚠️")}
      <select style="padding:7px 12px;border-radius:9px;border:1.5px solid #e0e0e0;font-family:inherit;font-size:.8rem;background:#fff;outline:none;cursor:pointer;margin-right:auto"
        onchange="G.repCls=this.value;setpg('reports')">
        <option value="all" ${G.repCls==="all"?"selected":""}>📚 جميع الفصول</option>
        ${classes.map(c=>`<option value="${c}" ${G.repCls===c?"selected":""}>${c}</option>`).join("")}
      </select>
    </div>

    <div style="font-size:.74rem;color:var(--text3);margin-bottom:10px;font-weight:600">
      عرض ${repRows.length} طالب${G.repCls!=="all"?" — فصل "+G.repCls:""}
    </div>

    <div class="th">← اسحب لرؤية المزيد →</div>
    <div class="tw"><table>
      <thead><tr>
        <th>الطالب</th><th>الفصل</th>
        <th style="cursor:pointer" onclick="G.repSortField='att';G.repSortDir=G.repSortField==='att'&&G.repSortDir==='desc'?'asc':'desc';setpg('reports')">
          أيام الحضور ${G.repSortField==="att"?arrow(G.repSortDir):""}
        </th>
        <th style="cursor:pointer" onclick="G.repSortField='abs';G.repSortDir=G.repSortField==='abs'&&G.repSortDir==='desc'?'asc':'desc';setpg('reports')">
          الغياب ${G.repSortField==="abs"?arrow(G.repSortDir):""}
        </th>
        <th>النسبة</th><th>التقييم</th>
      </tr></thead>
      <tbody>${repRows.map(s=>`<tr>
        <td><div class="flex"><div class="av av36 av-b">${ini(s.name)}</div><div><strong style="font-size:.82rem">${x(s.name)}</strong><div class="cs">${s.id}</div></div></div></td>
        <td><strong>${s.cls}</strong></td>
        <td style="color:var(--ok);font-weight:700">${(RECS[s.id]||[]).filter(r=>r.s==='حاضر').length}</td>
        <td style="color:${s.abs>=10?"var(--err)":"inherit"};font-weight:700">${s.abs} ${s.abs>=10?"⚠️":""}</td>
        <td><strong style="color:${s.att>=90?"var(--ok)":s.att>=75?"var(--warn)":"var(--err)"}">${s.att}%</strong></td>
        <td><span class="sb ${s.att>=90?"sb-pr":s.att>=75?"sb-ex":"sb-no"}">${s.att>=90?"✅ ممتاز":s.att>=75?"⚠️ متوسط":"❌ حرج"}</span></td>
      </tr>`).join("")}</tbody>
    </table></div>
  </div>`;
}
/* ══ SCHOOL SETTINGS PAGE ══ */
function pgScSettings(){
  const mySchool=SCHOOLS.find(s=>s.id===G.user.sId)||SCHOOLS[0];
  if(!mySchool) return `<div class="card"><div class="empty">لم يتم العثور على بيانات المدرسة</div></div>`;

  const allDays=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  const studyDays=mySchool.studyDays||["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس"];
  const periods=mySchool.periodsPerDay||6;
  const classes=mySchool.classes||[];
  const showPw=G.settingsShowPw||false;
  const savedMsg=G.settingsSaved?"<div class='al al-i' style='margin-bottom:14px;animation:su .3s ease'><span>✅</span><div class='al-text'><strong>تم حفظ التغييرات بنجاح</strong></div></div>":"";

  return `
  ${savedMsg}

  <!-- Study Days & Periods -->
  <div class="card" style="margin-bottom:16px">
    <!-- Absence Threshold Card -->
    <div class="card" style="margin:0 0 16px">
      <div class="ch" style="margin-bottom:10px">
        <div>
          <div class="ct" style="font-size:.9rem">🔔 حد تنبيه الغياب</div>
          <div class="cs">عدد أيام الغياب لإطلاق التنبيه لولي الأمر</div>
        </div>
        <span style="font-size:1.6rem;font-weight:900;color:var(--err)">${mySchool.absThreshold||10}</span>
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap">
        ${[5,7,10,12,15,20].map(n=>`<button onclick="setAbsThreshold(${n})"
          style="padding:6px 14px;border-radius:9px;font-size:.8rem;font-weight:700;
          border:1.5px solid ${(mySchool.absThreshold||10)===n?'var(--royal)':'var(--border)'};
          background:${(mySchool.absThreshold||10)===n?'var(--royal)':'var(--card-bg)'};
          color:${(mySchool.absThreshold||10)===n?'#fff':'var(--text2)'};cursor:pointer">${n} يوم</button>`).join("")}
      </div>
    </div>

        <div class="ch"><div class="ct">📅 أيام الدراسة وعدد الحصص</div></div>
    <div class="ff">
      <label class="fl">أيام الدراسة</label>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">
        ${allDays.map(d=>{
          const active=studyDays.includes(d);
          return `<button onclick="toggleStudyDay('${mySchool.id}','${d}')"
            style="padding:7px 16px;border-radius:20px;font-size:.8rem;font-weight:700;border:2px solid ${active?'var(--royal)':'#e0e0e0'};
            background:${active?'var(--royal)':'#fff'};color:${active?'#fff':'var(--text2)'};cursor:pointer;transition:all .18s">${d}</button>`;
        }).join("")}
      </div>
      <div style="font-size:.72rem;color:var(--text3);margin-top:6px">محدد: <strong>${studyDays.join("، ")||"—"}</strong> (${studyDays.length} أيام)</div>
    </div>
    <div class="ff">
      <label class="fl">عدد الحصص اليومية</label>
      <div style="display:flex;align-items:center;gap:12px;margin-top:6px;flex-wrap:wrap">
        ${[4,5,6,7,8,9].map(n=>`<button onclick="setPeriodsPerDay('${mySchool.id}',${n})"
          style="width:44px;height:44px;border-radius:11px;font-size:.95rem;font-weight:800;border:2px solid ${periods===n?'var(--royal)':'#e0e0e0'};
          background:${periods===n?'var(--royal)':'#fff'};color:${periods===n?'#fff':'var(--text2)'};cursor:pointer;transition:all .18s">${n}</button>`).join("")}
        <span style="font-size:.78rem;color:var(--text3)">الحصص/يوم</span>
      </div>
    </div>
    <div style="background:var(--bg2);border-radius:10px;padding:12px 14px;font-size:.78rem;color:var(--text2);margin-top:4px">
      📊 <strong>ملخص:</strong> ${studyDays.length} أيام × ${periods} حصص = <strong style="color:var(--royal)">${studyDays.length*periods} حصة أسبوعياً</strong>
    </div>
  </div>

  <!-- Classes Management -->
  <div class="card">
    <div class="ch" style="flex-wrap:wrap;gap:8px">
      <div class="ct">🏫 إدارة الفصول الدراسية</div>
      <button class="btn b-p b-s" onclick="showM('addClsM')">+ فصل جديد</button>
    </div>
    ${classes.length===0?`<div class="empty">لا توجد فصول مضافة بعد</div>`:`
    <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px">
      ${classes.map(c=>`
        <div style="display:flex;align-items:center;gap:0;background:var(--bg);border-radius:10px;overflow:hidden;border:1.5px solid #e8eaf6">
          <span style="padding:8px 14px;font-weight:800;font-size:.88rem;color:var(--royal)">🏫 ${x(c)}</span>
          <button onclick="deleteClass('${mySchool.id}','${c}')"
            style="padding:8px 10px;background:#ffebee;border:none;border-right:none;cursor:pointer;color:var(--err);font-size:.8rem;
            border-left:1px solid #ffcdd2;transition:background .15s" title="حذف الفصل">🗑️</button>
        </div>`).join("")}
    </div>`}
    <div style="font-size:.74rem;color:var(--text3)">
      عدد الفصول: <strong>${classes.length}</strong> — 
      الطلاب: <strong>${STUS.filter(s=>classes.includes(s.cls)).length}</strong>
    </div>

    <!-- Add Class Modal -->
    <div id="addClsM" class="mo H" onclick="if(event.target===this)hideM('addClsM')"><div class="mo-box">
      <div class="mo-drag"></div>
      <div class="mo-title">➕ إضافة فصل جديد <button class="mo-close" onclick="hideM('addClsM')">✕</button></div>
      <div class="ff">
        <label class="fl">اسم الفصل *</label>
        <input class="fi" id="newClsName" placeholder="مثل: 5A أو السادس ج" style="font-size:1rem;font-weight:700">
        <div class="fe" id="newClsNameE"></div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">
        <div style="font-size:.74rem;color:var(--text3);width:100%;margin-bottom:4px">اقتراحات سريعة:</div>
        ${["5A","5B","5C","6A","6B","6C","4A","4B","3A","3B"].filter(c=>!classes.includes(c)).slice(0,8).map(c=>`
          <button onclick="document.getElementById('newClsName').value='${c}'"
            style="padding:4px 12px;border-radius:16px;border:1.5px solid #e0e0e0;background:#fff;font-size:.76rem;font-weight:700;cursor:pointer">${c}</button>
        `).join("")}
      </div>
      <div class="bgrp">
        <button class="btn b-p" style="flex:1" onclick="addClass('${mySchool.id}')">➕ إضافة</button>
        <button class="btn b-o" onclick="hideM('addClsM')">إلغاء</button>
      </div>
    </div></div>
  </div>

  <!-- Storage Management -->
  <div class="card" style="margin-top:4px;border:1.5px dashed #c5cae9">
    <div class="ch" style="margin-bottom:10px"><div class="ct" style="font-size:.86rem;color:var(--text2)">💾 إدارة البيانات المحلية</div></div>
    <div style="font-size:.78rem;color:var(--text3);margin-bottom:12px">البيانات تُحفظ تلقائياً في متصفحك وتبقى بعد إغلاق النافذة</div>
    <div class="bgrp">
      <button class="btn b-p b-s" onclick="dbSave();showToast('✅ تم الحفظ يدوياً','t-ok')">💾 حفظ الآن</button>
      <button class="btn b-d b-s" onclick="showConfirm('⚠️ سيتم مسح جميع البيانات المحفوظة نهائياً!',dbClear)">🗑️ مسح المحفوظات</button>
    </div>
  </div>`;
}

/* Settings helper functions */
function toggleStudyDay(schId,day){
  const s=SCHOOLS.find(z=>z.id===schId);if(!s)return;
  s.studyDays=s.studyDays||[];
  const i=s.studyDays.indexOf(day);
  if(i>=0) s.studyDays.splice(i,1); else s.studyDays.push(day);
  dbSave();G.settingsSaved=false;setpg("school-settings");
}
function setPeriodsPerDay(schId,n){
  const s=SCHOOLS.find(z=>z.id===schId);if(!s)return;
  s.periodsPerDay=n;dbSave();G.settingsSaved=false;setpg("school-settings");
}
function setAbsThreshold(n){
  const s=SCHOOLS.find(z=>z.id===G.user?.sId)||SCHOOLS[0];
  if(s&&n>=1&&n<=60){s.absThreshold=n;dbSave();G.settingsSaved=false;setpg("school-settings");}
}
function addClass(schId){
  const inp=document.getElementById("newClsName");
  const nm=(inp?.value||"").trim();
  const ee=document.getElementById("newClsNameE");
  if(!nm){if(ee)ee.textContent="يرجى إدخال اسم الفصل";return;}
  const s=SCHOOLS.find(z=>z.id===schId);if(!s)return;
  s.classes=s.classes||[];
  if(s.classes.includes(nm)){if(ee)ee.textContent="هذا الفصل موجود بالفعل";return;}
  s.classes.push(nm);
  dbSave();showToast('✅ تم إضافة الفصل '+nm,'t-ok');
  hideM("addClsM");setpg("school-settings");
}
function deleteClass(schId,cls){
  const stuCount=STUS.filter(s=>s.cls===cls).length;
  const msg=stuCount>0
    ?`الفصل "${cls}" يحتوي على ${stuCount} طالب.\nسيتم تعيينهم بدون فصل. هل تريد المتابعة؟`
    :`هل تريد حذف الفصل "${cls}"؟`;
  showConfirm(msg,function(){
    const s=SCHOOLS.find(z=>z.id===schId);if(!s)return;
    s.classes=(s.classes||[]).filter(c=>c!==cls);
    STUS.filter(st=>st.cls===cls).forEach(st=>st.cls="");
    TEAS.forEach(t=>{t.classes=(t.classes||[]).filter(c=>c!==cls);});
    for(let i=SCHEDULE.length-1;i>=0;i--){if(SCHEDULE[i].cls===cls)SCHEDULE.splice(i,1);}
    dbSave();showToast('🗑️ تم حذف الفصل '+cls,'t-warn');
    setpg("school-settings");
  });
}
function saveAccountSettings(schId){
  if(!name){if(errEl)errEl.textContent="الاسم مطلوب";return;}
  if(!email||!/^\d+$/.test(email)){if(errEl)errEl.textContent="رقم الهوية / المعرّف غير صحيح";return;}
  if(pw&&pw!==pw2){if(errEl)errEl.textContent="كلمتا المرور غير متطابقتين";return;}
  if(pw&&pw.length<6){if(errEl)errEl.textContent="كلمة المرور يجب أن تكون 6 أحرف على الأقل";return;}
  const s=SCHOOLS.find(z=>z.id===schId);if(!s)return;
  const oldEmail=s.email;
  s.admin=name;s.phone=phone;s.email=email;
  if(oldEmail!==email&&USERS[oldEmail]){
    USERS[email]={...USERS[oldEmail],name,sName:s.name};
    delete USERS[oldEmail];
  } else if(USERS[oldEmail]){USERS[oldEmail].name=name;}
  if(pw){s.adminPw=pw;const uKey=USERS[email]?email:oldEmail;if(USERS[uKey])USERS[uKey].pw=pw;}
  if(G.user){G.user.name=name;if(G.user.email===oldEmail)G.user.email=email;}
  dbSave();showToast('✅ تم حفظ بيانات الحساب','t-ok');
  G.settingsSaved=true;setpg("school-settings");
  setTimeout(()=>{G.settingsSaved=false;},3000);
}

/* ══════════════════════════════════════════════════
   4. ATTENDANCE CALENDAR
   ══════════════════════════════════════════════════ */
function pgCalendar(){
  const classes=[...new Set(STUS.map(s=>s.cls))].sort();
  const yr=G.calYear, mo=G.calMonth;
  const monthNames=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  const dowNames=["أحد","اثنين","ثلاثاء","أربعاء","خميس","جمعة","سبت"];
  const daysInMonth=new Date(yr,mo+1,0).getDate();
  const firstDow=new Date(yr,mo,1).getDay();
  const today=new Date();

  // Gather status map for selected student or class average
  // Validate calStuId is in the role-filtered student list
  const myCalClasses=G.user.classes||[];
  const calBaseStusAll=G.user.role==='teacher'?STUS.filter(s=>myCalClasses.includes(s.cls)):STUS;
  if(G.calStuId&&!calBaseStusAll.find(s=>s.id===G.calStuId)) G.calStuId=null;
  const stuId=G.calStuId;
  const recMap={};
  if(stuId){
    (RECS[stuId]||[]).forEach(r=>{ recMap[r.d]=r.s; });
  } else {
    // Show presence % across relevant students for each day (role-aware)
    const myClasses=G.user.classes||[];
    const calBaseStus=G.user.role==='teacher'?STUS.filter(s=>myClasses.includes(s.cls)):STUS;
    calBaseStus.forEach(s=>(RECS[s.id]||[]).forEach(r=>{
      if(!recMap[r.d]) recMap[r.d]={pr:0,tot:0};
      recMap[r.d].tot++;
      if(r.s==="حاضر") recMap[r.d].pr++;
    }));
  }

  const dayStatus=(d)=>{
    const ds=`${yr}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    if(stuId) return recMap[ds]||null;
    const v=recMap[ds];
    if(!v) return null;
    const pct=v.pr/v.tot;
    return pct>=0.9?'pr':pct>=0.7?'la':'ab';
  };
  const statusClass=s=>({حاضر:'pr','غائب بعذر':'ex','غائب بدون عذر':'ab',متأخر:'la'})[s]||'nd';

  const cells=[];
  for(let i=0;i<firstDow;i++) cells.push(`<div class="cal-day empty"></div>`);
  for(let d=1;d<=daysInMonth;d++){
    const dow=new Date(yr,mo,d).getDay();
    const isWeekend=dow===5||dow===6;
    const isToday=yr===today.getFullYear()&&mo===today.getMonth()&&d===today.getDate();
    const st=dayStatus(d);
    const cls=isWeekend?'wk':(st?(stuId?statusClass(st):st):'nd');
    const ds=`${yr}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    cells.push(`<div class="cal-day ${cls}${isToday?' today':''}" title="${ds}${st?' — '+st:''}">${d}</div>`);
  }

  return `<div class="card">
    <div class="cal-nav">
      <button class="cal-nav-btn" onclick="G.calMonth--;if(G.calMonth<0){G.calMonth=11;G.calYear--;}setpg('calendar')">‹ السابق</button>
      <div style="font-weight:800;font-size:1rem;color:var(--royal)">${monthNames[mo]} ${yr}</div>
      <button class="cal-nav-btn" onclick="G.calMonth++;if(G.calMonth>11){G.calMonth=0;G.calYear++;}setpg('calendar')">التالي ›</button>
    </div>

    <!-- Filter by student -->
    <div style="display:flex;flex-wrap:wrap;gap:9px;margin-bottom:14px;padding:12px;background:var(--bg);border-radius:11px">
      <select style="padding:7px 12px;border-radius:9px;border:1.5px solid #e0e0e0;font-family:inherit;font-size:.8rem;background:#fff;outline:none"
        onchange="G.calStuId=this.value||null;setpg('calendar')">
        <option value="">📊 متوسط الفصل</option>
        ${(()=>{const myClasses=G.user.classes||[];const calStus=G.user.role==='teacher'?STUS.filter(s=>myClasses.includes(s.cls)):STUS;return calStus.map(s=>`<option value="${s.id}" ${G.calStuId===s.id?'selected':''}>${x(s.name)} (${s.cls})</option>`).join('');})()}
      </select>
      <button class="cal-nav-btn" onclick="G.calMonth=new Date().getMonth();G.calYear=new Date().getFullYear();setpg('calendar')">اليوم</button>
      <input type="month" class="fi" style="padding:5px 9px;width:auto;font-size:.76rem"
        value="${G.calYear}-${String(G.calMonth+1).padStart(2,'0')}"
        onchange="(v=>{if(v){const[y,m]=v.split('-');G.calYear=+y;G.calMonth=+m-1;setpg('calendar')}})(this.value)">
    </div>

    <!-- Day-of-week headers -->
    <div class="cal-grid">
      ${dowNames.map(d=>`<div class="cal-dow">${d}</div>`).join('')}
      ${cells.join('')}
    </div>

    <div class="cal-legend">
      <div class="cal-legend-item"><div class="cal-legend-dot" style="background:#a5d6a7"></div>حاضر</div>
      <div class="cal-legend-item"><div class="cal-legend-dot" style="background:#ffcc80"></div>متأخر</div>
      <div class="cal-legend-item"><div class="cal-legend-dot" style="background:#ffcdd2"></div>غائب</div>
      <div class="cal-legend-item"><div class="cal-legend-dot" style="background:#ffe0b2"></div>بعذر</div>
      <div class="cal-legend-item"><div class="cal-legend-dot" style="background:#f5f5f5"></div>عطلة</div>
      ${!stuId?`<span style="font-size:.7rem;color:var(--text3);margin-right:auto">اللون يعكس متوسط حضور جميع الطلاب</span>`:''}
    </div>
  </div>

  <!-- Monthly stats card -->
  <div class="two">
    <div class="card" style="margin:0">
      <div class="ct" style="margin-bottom:12px">📊 إحصائيات ${monthNames[mo]}</div>
      ${stuId?`
        ${(()=>{
          const s=STUS.find(z=>z.id===stuId);
          const recs=Object.entries(recMap);
          const pr=recs.filter(([,v])=>v==='حاضر').length;
          const ab=recs.filter(([,v])=>v==='غائب بدون عذر').length;
          const ex=recs.filter(([,v])=>v==='غائب بعذر').length;
          const la=recs.filter(([,v])=>v==='متأخر').length;
          const tot=recs.length;
          return `<div style="display:flex;flex-direction:column;gap:8px">
            <div class="flex-b"><span style="font-size:.8rem">✅ حاضر</span><strong style="color:var(--ok)">${pr} يوم</strong></div>
            <div class="flex-b"><span style="font-size:.8rem">❌ غائب</span><strong style="color:var(--err)">${ab} يوم</strong></div>
            <div class="flex-b"><span style="font-size:.8rem">📋 بعذر</span><strong style="color:var(--warn)">${ex} يوم</strong></div>
            <div class="flex-b"><span style="font-size:.8rem">⏰ متأخر</span><strong style="color:#1565c0">${la} يوم</strong></div>
            <div style="margin-top:4px">${pb(tot>0?Math.round(pr/tot*100):0)}</div>
            <div style="font-size:.76rem;color:var(--text3);text-align:center">${tot>0?Math.round(pr/tot*100):0}% نسبة حضور هذا الشهر</div>
          </div>`;
        })()}
      `:`<div style="font-size:.82rem;color:var(--text3);text-align:center;padding:12px">اختر طالباً لعرض إحصائياته الشهرية</div>`}
    </div>
    <div class="card" style="margin:0">
      <div class="ct" style="margin-bottom:12px">📅 الأيام الدراسية</div>
      <div style="display:flex;flex-direction:column;gap:7px;font-size:.8rem">
        <div class="flex-b"><span>إجمالي أيام الشهر</span><strong>${daysInMonth}</strong></div>
        <div class="flex-b"><span>أيام العطلة (جمعة وسبت)</span><strong style="color:var(--text3)">${[...Array(daysInMonth)].filter((_,i)=>{const d=new Date(yr,mo,i+1).getDay();return d===5||d===6;}).length}</strong></div>
        <div class="flex-b"><span>أيام الدراسة</span><strong style="color:var(--ok)">${[...Array(daysInMonth)].filter((_,i)=>{const d=new Date(yr,mo,i+1).getDay();return d!==5&&d!==6;}).length}</strong></div>
      </div>
    </div>
  </div>`;
}

/* ══════════════════════════════════════════════════
   5. ADVANCED ANALYTICS
   ══════════════════════════════════════════════════ */
function pgAnalytics(){
  const allAnalClasses=[...new Set(STUS.map(s=>s.cls))].sort();
  const classes=G.user.role==='teacher'?allAnalClasses.filter(c=>(G.user.classes||[]).includes(c)):allAnalClasses;
  if(G.analCls!=="all"&&!classes.includes(G.analCls)) G.analCls="all";
  // Role-aware: teacher sees only their own class students
  const baseStus=G.user.role==='teacher'
    ? STUS.filter(s=>(G.user.classes||[]).includes(s.cls))
    : STUS;
  const filtStu=G.analCls==="all"?baseStus:baseStus.filter(s=>s.cls===G.analCls);

  const avgAtt=filtStu.length?(filtStu.reduce((a,s)=>a+s.att,0)/filtStu.length).toFixed(1):0;
  const avgAbs=filtStu.length?(filtStu.reduce((a,s)=>a+s.abs,0)/filtStu.length).toFixed(1):0;
  const atRisk=filtStu.filter(s=>s.abs>=10).length;
  const perfect=filtStu.filter(s=>s.att>=95).length;
  const improved=filtStu.filter(s=>s.att>=80&&s.att<90).length;

  // Top/bottom 3
  const sorted=[...filtStu].sort((a,b)=>b.att-a.att);
  const top3=sorted.slice(0,3);
  const bot3=sorted.slice(-3).reverse();

  // Distribution buckets
  const dist=[
    {label:"95-100%",color:"#2e7d32",count:filtStu.filter(s=>s.att>=95).length},
    {label:"85-94%",color:"#43a047",count:filtStu.filter(s=>s.att>=85&&s.att<95).length},
    {label:"75-84%",color:"#f57c00",count:filtStu.filter(s=>s.att>=75&&s.att<85).length},
    {label:"60-74%",color:"#ef6c00",count:filtStu.filter(s=>s.att>=60&&s.att<75).length},
    {label:"<60%",color:"#c62828",count:filtStu.filter(s=>s.att<60).length},
  ];
  const maxDist=Math.max(...dist.map(d=>d.count),1);

  const rankColor=(i)=>i===0?"#f9a825":i===1?"#90a4ae":i===2?"#cd7f32":"var(--royal-l)";
  const tabBtn=(v,l)=>`<button onclick="G.analCls='${v}';setpg('analytics')"
    style="padding:5px 12px;border-radius:18px;font-size:.76rem;font-weight:700;border:none;cursor:pointer;transition:all .16s;
    background:${G.analCls===v?'var(--royal)':'#e8eaf6'};color:${G.analCls===v?'#fff':'var(--text2)'}">${l}</button>`;

  return `
  <!-- KPI Cards -->
  <div class="anal-kpi">
    <div class="kpi-card"><div class="kpi-val" style="color:var(--ok)">${avgAtt}%</div><div class="kpi-lbl">متوسط الحضور</div><div class="kpi-trend ${avgAtt>=90?'kpi-up':'kpi-dn'}">${avgAtt>=90?'▲ ممتاز':'▼ يحتاج تحسين'}</div></div>
    <div class="kpi-card"><div class="kpi-val" style="color:var(--warn)">${avgAbs}</div><div class="kpi-lbl">متوسط الغياب</div><div class="kpi-trend ${avgAbs<=5?'kpi-up':'kpi-dn'}">${avgAbs<=5?'▲ منخفض':'▼ مرتفع'}</div></div>
    <div class="kpi-card"><div class="kpi-val" style="color:var(--err)">${atRisk}</div><div class="kpi-lbl">في خطر (10+ غياب)</div><div class="kpi-trend kpi-dn">${filtStu.length?Math.round(atRisk/filtStu.length*100):0}% من الطلاب</div></div>
    <div class="kpi-card"><div class="kpi-val" style="color:#1565c0">${perfect}</div><div class="kpi-lbl">حضور مثالي (95%+)</div><div class="kpi-trend kpi-up">${filtStu.length?Math.round(perfect/filtStu.length*100):0}% من الطلاب</div></div>
  </div>

  <!-- Filters -->
  <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:16px;padding:10px 12px;background:#fff;border-radius:11px;box-shadow:var(--sh)">
    <span style="font-size:.75rem;font-weight:700;color:var(--text3);line-height:28px">فلتر الفصل:</span>
    ${tabBtn("all","الكل")}
    ${classes.map(c=>tabBtn(c,c)).join("")}
  </div>

  <div class="two">
    <!-- Distribution chart -->
    <div class="card" style="margin:0">
      <div class="ct" style="margin-bottom:14px">📊 توزيع نسب الحضور</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${dist.map(d=>`
          <div>
            <div class="flex-b" style="margin-bottom:3px">
              <span style="font-size:.76rem;font-weight:700;color:var(--text2)">${d.label}</span>
              <span style="font-size:.76rem;font-weight:800;color:${d.color}">${d.count} طالب</span>
            </div>
            <div style="height:10px;background:#f0f0f0;border-radius:5px;overflow:hidden">
              <div style="height:100%;width:${Math.round(d.count/maxDist*100)}%;background:${d.color};border-radius:5px;transition:width .5s ease"></div>
            </div>
          </div>`).join("")}
      </div>
    </div>

    <!-- Status pie -->
    <div class="card" style="margin:0">
      <div class="ct" style="margin-bottom:14px">🔵 حالة الطلاب اليوم</div>
      ${(()=>{
        const pr=filtStu.filter(s=>s.status==="حاضر").length;
        const ab=filtStu.filter(s=>s.status==="غائب بدون عذر").length;
        const ex=filtStu.filter(s=>s.status==="غائب بعذر").length;
        const la=filtStu.filter(s=>s.status==="متأخر").length;
        return pie([
          {l:"حاضر",v:Math.round(pr/filtStu.length*100)||0,c:"#2e7d32"},
          {l:"غائب",v:Math.round(ab/filtStu.length*100)||0,c:"#c62828"},
          {l:"بعذر",v:Math.round(ex/filtStu.length*100)||0,c:"#f57c00"},
          {l:"متأخر",v:Math.round(la/filtStu.length*100)||0,c:"#1565c0"},
        ]);
      })()}
    </div>
  </div>

  <!-- Top / Bottom rankings -->
  <div class="two" style="margin-top:16px">
    <div class="card" style="margin:0">
      <div class="ct" style="margin-bottom:12px;color:var(--ok)">🏆 الأعلى حضوراً</div>
      <div class="rank-list">
        ${top3.map((s,i)=>`
          <div class="rank-row">
            <div class="rank-num" style="background:${rankColor(i)}">${i+1}</div>
            <div class="av av36 av-b" style="font-size:.66rem">${ini(s.name)}</div>
            <div style="flex:1;min-width:0">
              <div style="font-size:.8rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${x(s.name)}</div>
              <div style="font-size:.68rem;color:var(--text3)">${s.cls}</div>
            </div>
            <strong style="color:var(--ok);font-size:.88rem">${s.att}%</strong>
          </div>`).join("")}
      </div>
    </div>
    <div class="card" style="margin:0">
      <div class="ct" style="margin-bottom:12px;color:var(--err)">⚠️ الأكثر غياباً</div>
      <div class="rank-list">
        ${bot3.map((s,i)=>`
          <div class="rank-row">
            <div class="rank-num" style="background:${["#c62828","#e53935","#ef5350"][i]}">${i+1}</div>
            <div class="av av36 av-b" style="font-size:.66rem">${ini(s.name)}</div>
            <div style="flex:1;min-width:0">
              <div style="font-size:.8rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${x(s.name)}</div>
              <div style="font-size:.68rem;color:var(--text3)">${s.cls}</div>
            </div>
            <strong style="color:var(--err);font-size:.88rem">${s.abs} يوم</strong>
          </div>`).join("")}
      </div>
    </div>
  </div>

  <!-- Trend prediction card -->
  <div class="card" style="margin-top:16px">
    <div class="ct" style="margin-bottom:12px">🔮 تنبؤ المخاطر</div>
    <div style="font-size:.78rem;color:var(--text3);margin-bottom:12px">الطلاب الذين قد يصلون لحد الغياب المفرط إذا استمر النمط الحالي</div>
    ${(()=>{
      const risky=filtStu.filter(s=>s.abs>=6&&s.abs<10);
      if(!risky.length) return `<div class="empty">✅ لا يوجد طلاب في منطقة الخطر حالياً</div>`;
      return risky.map(s=>`
        <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:#fff8e1;border-radius:10px;margin-bottom:8px;border:1px solid #ffe082">
          <div class="av av36 av-o" style="font-size:.66rem">${ini(s.name)}</div>
          <div style="flex:1">
            <div style="font-size:.8rem;font-weight:700">${x(s.name)}</div>
            <div style="font-size:.7rem;color:var(--warn)">غاب ${s.abs} أيام — يحتاج ${10-s.abs} أيام للوصول للحد</div>
          </div>
          <button class="btn b-p b-xs" onclick="quickMsgParent('${s.id}')">تنبيه ولي الأمر</button>
        </div>`).join('');
    })()}
  </div>`;
}

/* ══════════════════════════════════════════════════
   6. WEEKLY SCHEDULE
   ══════════════════════════════════════════════════ */
function pgSchedule(teacherMode=false){
  const mySchool=SCHOOLS.find(s=>s.id===G.user?.sId)||SCHOOLS[0];
  const studyDays=mySchool?.studyDays||["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس"];
  const periods=mySchool?.periodsPerDay||7;
  // In teacher mode: show only teacher's assigned classes
  const allClasses=[...new Set(STUS.map(s=>s.cls))].sort();
  const teaClasses= teacherMode ? (G.user.classes||[]) : allClasses;
  const classes= teaClasses.length ? teaClasses : allClasses;
  // Ensure schedCls is valid for this user
  if(!classes.includes(G.schedCls)&&classes.length) G.schedCls=classes[0];

  const getEntry=(day,period,cls)=>SCHEDULE.find(s=>s.day===day&&s.period===period&&s.cls===cls);
  const subjectColors={"الرياضيات":"#e3f2fd","العلوم":"#e8f5e9","اللغة العربية":"#fff8e1","التربية الإسلامية":"#f3e5f5","الاجتماعيات":"#fce4ec","الحاسوب":"#e0f7fa","التربية البدنية":"#f1f8e9","الفنون":"#fff3e0"};
  const subjectTextColors={"الرياضيات":"#1565c0","العلوم":"#2e7d32","اللغة العربية":"#e65100","التربية الإسلامية":"#6a1b9a","الاجتماعيات":"#880e4f","الحاسوب":"#006064","التربية البدنية":"#33691e","الفنون":"#bf360c"};
  const pgKey=teacherMode?'schedule':'schedule';

  const tabBtn=(v,l)=>`<button onclick="G.schedCls='${v}';setpg(pgKey)"
    style="padding:5px 14px;border-radius:18px;font-size:.78rem;font-weight:700;border:none;cursor:pointer;transition:all .16s;
    background:${G.schedCls===v?'var(--royal)':'var(--bg2)'};color:${G.schedCls===v?'#fff':'var(--text2)'}">${l}</button>`;

  const gridCols=`auto ${studyDays.map(()=>'1fr').join(' ')}`;

  let gridRows=`<div class="sched-period-label" style="background:var(--bg2);font-weight:800;color:var(--royal)">الحصة</div>`;
  studyDays.forEach(day=>{ gridRows+=`<div class="sched-header">${day}</div>`; });

  for(let p=1;p<=periods;p++){
    gridRows+=`<div class="sched-period-label">${p}</div>`;
    studyDays.forEach(day=>{
      const entry=getEntry(day,p,G.schedCls);
      // In teacher mode: only show editable if this is the teacher's entry
      // Use _teaId if available (from doImpTeacher), otherwise match by email
      const myTeaId=G.user._teaId||(TEAS.find(t=>t.email===G.user.email)?.id)||null;
      const isOwn=!teacherMode||(entry&&entry.teacherId===myTeaId);
      const bgColor=entry?subjectColors[entry.subject]||"#f0f2ff":"transparent";
      const txtColor=entry?subjectTextColors[entry.subject]||"var(--royal)":"var(--text3)";
      const tea=entry?TEAS.find(t=>t.id===entry.teacherId):null;
      const canEdit=!teacherMode||isOwn;
      gridRows+=`<div class="sched-cell ${entry?'has-class':''}" style="background:${bgColor};${!canEdit&&entry?'opacity:.7;cursor:default':''}"
          onclick="${canEdit?`schedCellClick('${day}',${p},'${G.schedCls}')`:''}">
          ${entry?`
            <div class="sched-subject" style="color:${txtColor}">${x(entry.subject)}</div>
            <div class="sched-teacher">${tea?x(tea.name.split(' ')[0]):'—'}</div>
            ${canEdit?`<button onclick="event.stopPropagation();deleteScheduleEntry('${entry.id}')"
              style="position:absolute;top:3px;left:3px;background:none;border:none;font-size:.65rem;color:#ccc;cursor:pointer;padding:1px;line-height:1;opacity:0" class="del-sch-btn">✕</button>`:''}
          `:`${canEdit?`<div style="font-size:1.2rem;color:#e0e0e0;text-align:center">+</div>`:''}`}
        </div>`;
    });
  }

  return `
  <div style="margin-bottom:14px;display:flex;flex-wrap:wrap;gap:9px;align-items:center">
    ${teacherMode?`<div style="font-size:.78rem;color:var(--text3)">🏫 فصولي:</div>`:`<div style="font-size:.78rem;font-weight:700;color:var(--text3)">الفصل:</div>`}
    ${classes.map(c=>tabBtn(c,c)).join('')}
    <button class="btn b-p b-s" style="margin-right:auto" onclick="showM('addSchEntryM')">+ إضافة حصة</button>
  </div>
  ${teacherMode?`<div class="al al-i" style="margin-bottom:12px"><span>ℹ️</span><div class="al-text">أنت تعرض جدول فصولك فقط. يمكنك إضافة وتعديل حصصك الخاصة.</div></div>`:''}

  <div style="overflow-x:auto">
    <div class="sched-grid" style="display:grid;grid-template-columns:${gridCols};min-width:${studyDays.length*110+60}px">
      ${gridRows}
    </div>
  </div>

  <style>.sched-cell:hover .del-sch-btn{opacity:1!important}
  <style id="print-styles">
    .pdf-container { font-family: 'Cairo', sans-serif; direction: rtl; padding: 20px; background: #fff; color: #1a1a2e; }
    .pdf-header { text-align: center; margin-bottom: 20px; color: #1a237e; }
    .pdf-header h2 { margin: 0; font-size: 22px; }
    .pdf-header p { margin: 5px 0 0; color: #546e7a; font-size: 14px; }
    .pdf-table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px; }
    .pdf-table th, .pdf-table td { border: 1px solid #e0e0e0; padding: 8px; text-align: center; }
    .pdf-table th { background: #1a237e; color: #fff; font-weight: bold; }
    .pdf-table tr:nth-child(even) { background: #f8f9ff; }
    .pdf-footer { margin-top: 20px; text-align: center; font-size: 10px; color: #78909c; }

    .pr-stats { display: flex; gap: 10px; margin-bottom: 20px; justify-content: center; }
    .pr-stat { flex: 1; padding: 12px; border-radius: 8px; text-align: center; color: #fff; }
    .pr-bar-bg { background: #e0e0e0; height: 12px; border-radius: 6px; width: 100%; margin-bottom: 20px; position: relative; }
    .pr-bar-fg { background: #00897b; height: 100%; border-radius: 6px; text-align: center; color: #fff; font-size: 10px; line-height: 12px; font-weight: bold; }
  </style>
</style>

  <!-- Add Schedule Entry Modal -->
  <div id="addSchEntryM" class="mo H" onclick="if(event.target===this)hideM('addSchEntryM')"><div class="mo-box">
    <div class="mo-drag"></div>
    <div class="mo-title">${G.schedEditId?"✏️ تعديل حصة":"➕ إضافة حصة"} <button class="mo-close" onclick="G.schedEditId=null;hideM('addSchEntryM')">✕</button></div>
    <div class="frow">
      <div class="ff"><label class="fl">اليوم</label>
        <select class="fs" id="schDay">
          ${studyDays.map(d=>`<option value="${d}" ${G.schedEditDay===d?'selected':''}>${d}</option>`).join('')}
        </select>
      </div>
      <div class="ff"><label class="fl">الحصة</label>
        <select class="fs" id="schPeriod">
          ${[...Array(periods)].map((_,i)=>`<option value="${i+1}" ${G.schedEditPeriod===i+1?'selected':''}>${i+1}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="frow">
      <div class="ff"><label class="fl">الفصل</label>
        <select class="fs" id="schCls">
          ${classes.map(c=>`<option value="${c}" ${G.schedCls===c?'selected':''}>${c}</option>`).join('')}
        </select>
      </div>
      <div class="ff"><label class="fl">المادة</label>
        <select class="fs" id="schSub" onchange="document.getElementById('schSubCustomFF').style.display=this.value==='__custom__'?'block':'none'">
          ${Object.keys(subjectColors).map(s=>`<option>${s}</option>`).join('')}
          <option value="__custom__">أخرى...</option>
        </select>
      </div>
    </div>
    <div class="ff" id="schSubCustomFF" style="display:none">
      <label class="fl">اسم المادة</label>
      <input class="fi" id="schSubCustom" placeholder="أدخل اسم المادة">
    </div>
    <div class="ff"><label class="fl">المعلم</label>
      <select class="fs" id="schTea">
        <option value="">— بدون معلم —</option>
        ${TEAS.map(t=>`<option value="${t.id}" ${teacherMode&&(t.id===G.user._teaId||t.email===G.user.email)?'selected':''}>${x(t.name)}</option>`).join('')}
      </select>
    </div>
    <div id="schEntryErr" class="fe" style="margin-bottom:8px"></div>
    <div class="bgrp">
      <button class="btn b-p" style="flex:1" onclick="addScheduleEntry()">➕ إضافة</button>
      <button class="btn b-o" onclick="hideM('addSchEntryM')">إلغاء</button>
    </div>
  </div></div>`;
}

function schedCellClick(day,period,cls){
  const entry=SCHEDULE.find(s=>s.day===day&&s.period===period&&s.cls===cls);
  if(entry){G.schedEditId=entry.id;}
  else{G.schedEditDay=day;G.schedEditPeriod=period;}
  showM('addSchEntryM');
  setTimeout(()=>{
    const dayEl=document.getElementById('schDay');
    const perEl=document.getElementById('schPeriod');
    if(dayEl) dayEl.value=day;
    if(perEl) perEl.value=period;
    const subEl=document.getElementById('schSub');
    if(subEl) subEl.addEventListener('change',function(){
      document.getElementById('schSubCustomFF').style.display=this.value==='__custom__'?'block':'none';
    });
  },50);
}

function addScheduleEntry(){
  const day=document.getElementById('schDay')?.value||'';
  const period=parseInt(document.getElementById('schPeriod')?.value||'1');
  const cls=document.getElementById('schCls')?.value||'';
  const subSel=document.getElementById('schSub')?.value||'';
  const subCustom=document.getElementById('schSubCustom')?.value?.trim()||'';
  const subject=subSel==='__custom__'?subCustom:subSel;
  const errEl=document.getElementById('schEntryErr');
  if(!day||!cls||!subject){if(errEl)errEl.textContent='يرجى ملء جميع الحقول المطلوبة';return;}

  // Get teacher ID: in teacher mode use _teaId, else use form value
  const isTeacherMode=G.user.role==='teacher';
  let teaId;
  if(isTeacherMode){
    // Auto-use the current teacher's ID
    teaId=G.user._teaId||(TEAS.find(t=>t.email===G.user.email)?.id)||'';
  } else {
    teaId=document.getElementById('schTea')?.value||'';
  }

  // In teacher mode: validate the class is the teacher's
  if(isTeacherMode&&!(G.user.classes||[]).includes(cls)){
    if(errEl)errEl.textContent='لا يمكنك إضافة حصة لفصل غير مسند إليك';return;
  }

  // Remove existing entry at same slot
  const idx=SCHEDULE.findIndex(s=>s.day===day&&s.period===period&&s.cls===cls);
  if(idx>=0) SCHEDULE.splice(idx,1);
  const existIdx=SCHEDULE.findIndex(e=>e.day===day&&e.period===period&&e.cls===cls);
  if(existIdx>=0) SCHEDULE.splice(existIdx,1);
  SCHEDULE.push({id:'sch'+(++SCH_ID_CTR),day,period,cls,subject,teacherId:teaId||null});
  dbSave();showToast('✅ تم إضافة الحصة: '+subject,'t-ok');
  hideM('addSchEntryM');setpg('schedule');
}

function deleteScheduleEntry(id){
  const idx=SCHEDULE.findIndex(s=>s.id===id);
  if(idx>=0){SCHEDULE.splice(idx,1);dbSave();setpg('schedule');}
}

/* ══════════════════════════════════════════════════
   7. PARENT PORTAL V2
   ══════════════════════════════════════════════════ */
function rParentPortal(el){
  if(!el) return;
  const acct=G.parentAccount;
  if(!acct){G.sc="landing";render();return;}
  const stus=acct.stuIds.map(id=>STUS.find(s=>s.id===id)).filter(Boolean);
  if(!stus.length){
    el.innerHTML=`<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:16px;direction:rtl;font-family:Cairo,sans-serif;padding:40px"><div style="font-size:3rem">⚠️</div><div style="font-size:1.1rem;font-weight:700;color:var(--royal)">لم يتم العثور على بيانات الطالب</div><div style="font-size:.85rem;color:var(--text3)">رقم الطالب غير مرتبط بهذا الحساب أو تم حذفه</div><button onclick="G.sc='landing';G.parentAccount=null;render()" style="margin-top:8px;padding:10px 24px;border-radius:10px;border:none;background:var(--royal);color:#fff;font-family:inherit;font-size:.9rem;font-weight:700;cursor:pointer">العودة للصفحة الرئيسية</button></div>`;
    return;
  }
  const tabs=[{id:"home",l:"🏠 الرئيسية"},{id:"calendar",l:"📅 التقويم"},{id:"messages",l:"💬 الرسائل"},{id:"reports",l:"📊 التقارير"}];

  el.innerHTML=`
    <div class="pp-topbar">
      <div class="pp-logo">
        <div class="pp-logo-icon">👨‍👩‍👧</div>
        <div>
          <div class="pp-logo-name">بوابة ولي الأمر</div>
          <div style="font-size:.7rem;color:var(--text3)">أهلاً، ${x(acct.name)}</div>
        </div>
      </div>
      ${G.impStack.length>0 ? `<button class="btn b-o b-s" style="background:var(--warn);color:#fff;border:none;" onclick="stopImp()">← العودة لحساب المدير</button>` : `<button class="btn b-d b-s" onclick="G.parentAccount=null;G.sc='landing';render()">⏻ خروج</button>`}
      <button class="dark-toggle" onclick="toggleDarkMode()" title="تبديل المظهر" style="margin-right:8px"></button>
    </div>
    <div class="pp-body">
      <div class="pp-nav">
        ${tabs.map(t=>`<button class="pp-tab ${G.parentPg===t.id?'on':''}" onclick="G.parentPg='${t.id}';render()">${t.l}</button>`).join('')}
      </div>
      ${renderParentPg(acct,stus)}
    </div>`;
}

function renderParentPg(acct,stus){
  if(G.parentPg==="home") return renderPPHome(acct,stus);
  if(G.parentPg==="calendar") return renderPPCalendar(acct,stus);
  if(G.parentPg==="messages") return renderPPMessages(acct,stus);
  if(G.parentPg==="reports") return renderPPReports(acct,stus);
  if(G.parentPg==="compose") return renderPPCompose(acct,stus);
  return '';
}

function renderPPCompose(acct,stus){
  const r=G.parentReplyTo||{};
  return `<div class="pp-stu-card">
    <div style="font-weight:800;font-size:.9rem;color:var(--royal);margin-bottom:14px">↩️ رد على الرسالة</div>
    <div style="font-size:.8rem;color:var(--text2);margin-bottom:10px">إلى: <strong>${x(r.toEmail||'')}</strong></div>
    <div class="ff" style="margin-bottom:10px">
      <label class="fl">الموضوع</label>
      <input class="fi" id="ppReplySubject" value="${x(r.subject||'')}">
    </div>
    <div class="ff" style="margin-bottom:12px">
      <label class="fl">الرسالة *</label>
      <textarea class="fi" id="ppComposeReplyBody" style="min-height:100px;resize:vertical;font-family:inherit" placeholder="اكتب ردك هنا..."></textarea>
    </div>
    <div class="bgrp">
      <button class="btn b-p" style="flex:1" onclick="ppSendReply('${x(r.toEmail||'')}',document.getElementById('ppReplySubject')?.value||'رد','${r.stuId||stus[0]?.id||''}')">📤 إرسال</button>
      <button class="btn b-o" onclick="G.parentPg='messages';G.parentReplyTo=null;render()">إلغاء</button>
    </div>
  </div>`;
}

function renderPPHome(acct,stus){
  return stus.map(s=>{
    const pc=s.att>=90?"var(--ok)":s.att>=75?"var(--warn)":"var(--err)";
    const recs=(RECS[s.id]||[]).slice(0,5);
    return `<div class="pp-stu-card">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
        <div class="av" style="width:52px;height:52px;background:linear-gradient(135deg,var(--royal),var(--royal-l));font-size:1rem;flex-shrink:0">${ini(s.name)}</div>
        <div>
          <div style="font-size:1rem;font-weight:800;color:var(--royal)">${x(s.name)}</div>
          <div style="font-size:.78rem;color:var(--text3)">الفصل ${s.cls} — ${x(s.grade)}</div>
        </div>
        <span class="sb ${scls(s.status)}" style="margin-right:auto">${sem(s.status)} ${x(s.status)}</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:14px">
        <div class="rs"><div class="rsv" style="color:${pc}">${s.att}%</div><div class="rsl">نسبة الحضور</div></div>
        <div class="rs"><div class="rsv" style="color:${s.abs>=10?"var(--err)":"var(--warn)"}">${s.abs}</div><div class="rsl">أيام الغياب</div></div>
        <div class="rs"><div class="rsv" style="font-size:1rem">${sem(s.status)}</div><div class="rsl">آخر حالة</div></div>
      </div>
      ${pb(s.att)}
      ${s.abs>=10?`<div class="al al-d" style="margin-top:10px"><span>⚠️</span><div class="al-text"><strong>تنبيه: غياب مفرط — يرجى التواصل مع المدرسة</strong></div></div>`:""}
      ${s.badges.length?`<div style="margin:10px 0">${s.badges.map(b=>`<span class="bchip">🏅 ${x(b)}</span>`).join("")}</div>`:""}
      <div style="font-size:.78rem;font-weight:700;color:var(--text2);margin-top:12px;margin-bottom:7px">📅 آخر السجلات</div>
      <div class="rlist">${recs.map(r=>`<div class="ritem"><div class="rdate">${r.d}</div><span class="sb ${scls(r.s)}">${sem(r.s)} ${x(r.s)}</span></div>`).join('')||`<div style="text-align:center;color:var(--text3);font-size:.8rem">لا توجد سجلات</div>`}</div>
    </div>`;
  }).join('');
}

function renderPPCalendar(acct,stus){
  const yr=G.calYear,mo=G.calMonth;
  const monthNames=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  const dowNames=["أحد","اثنين","ثلاثاء","أربعاء","خميس","جمعة","سبت"];
  const daysInMonth=new Date(yr,mo+1,0).getDate();
  const firstDow=new Date(yr,mo,1).getDay();
  const today=new Date();

  return stus.map(s=>{
    const recMap={};
    (RECS[s.id]||[]).forEach(r=>{ recMap[r.d]=r.s; });
    const statusClass=st=>({حاضر:'pr','غائب بعذر':'ex','غائب بدون عذر':'ab',متأخر:'la'})[st]||'nd';
    const cells=[];
    for(let i=0;i<firstDow;i++) cells.push(`<div class="cal-day empty"></div>`);
    for(let d=1;d<=daysInMonth;d++){
      const dow=new Date(yr,mo,d).getDay();
      const isWeekend=dow===5||dow===6;
      const isToday=yr===today.getFullYear()&&mo===today.getMonth()&&d===today.getDate();
      const ds=`${yr}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const st=recMap[ds];
      const cls=isWeekend?'wk':(st?(stuId?statusClass(st):st):'nd');
      cells.push(`<div class="cal-day ${cls}${isToday?' today':''}" title="${ds}${st?' — '+st:''}">${d}</div>`);
    }
    return `<div class="pp-stu-card">
      <div style="font-weight:800;font-size:.9rem;color:var(--royal);margin-bottom:10px">📅 ${monthNames[mo]} ${yr} — ${x(s.name)}</div>
      <div style="display:flex;gap:8px;margin-bottom:10px">
        <button class="cal-nav-btn" onclick="G.calMonth--;if(G.calMonth<0){G.calMonth=11;G.calYear--;}render()">‹</button>
        <button class="cal-nav-btn" style="flex:1;text-align:center" onclick="G.calMonth=new Date().getMonth();G.calYear=new Date().getFullYear();render()">اليوم</button>
        <button class="cal-nav-btn" onclick="G.calMonth++;if(G.calMonth>11){G.calMonth=0;G.calYear++;}render()">›</button>
      </div>
      <div class="cal-grid">${dowNames.map(d=>`<div class="cal-dow">${d}</div>`).join('')}${cells.join('')}</div>
      <div class="cal-legend" style="margin-top:8px">
        <div class="cal-legend-item"><div class="cal-legend-dot" style="background:#a5d6a7"></div>حاضر</div>
        <div class="cal-legend-item"><div class="cal-legend-dot" style="background:#ffcdd2"></div>غائب</div>
        <div class="cal-legend-item"><div class="cal-legend-dot" style="background:#ffe0b2"></div>بعذر</div>
        <div class="cal-legend-item"><div class="cal-legend-dot" style="background:#bbdefb"></div>متأخر</div>
      </div>
    </div>`;
  }).join('');
}

function renderPPMessages(acct,stus){
  const msgs=stus.flatMap(s=>{
    const pEmail=parentEmail(s.id);
    return MSGS.filter(m=>(m.toIds||[]).includes(pEmail)||m.fromId===pEmail)
      .sort((a,b)=>new Date(b.time)-new Date(a.time))
      .map(m=>({...m,stuName:s.name,stuId:s.id,pEmail}));
  }).sort((a,b)=>new Date(b.time)-new Date(a.time));

  const senderLabel=email=>{
    const u=USERS[email];
    const roles={superadmin:"مسؤول",schooladmin:"مدير",teacher:"معلم"};
    return u?`${u.name} (${roles[u.role]||""})`:(email.startsWith('parent_')?'ولي أمر':email);
  };
  const fmtT=iso=>new Date(iso).toLocaleString('ar-SA',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});

  return `<div class="pp-stu-card">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
      <div class="ct">📬 رسائل المدرسة</div>
      <span style="font-size:.72rem;color:var(--text3)">${msgs.length} رسالة${msgs.filter(m=>!(m.readBy||[]).includes(m.pEmail)).length>0?' · '+msgs.filter(m=>!(m.readBy||[]).includes(m.pEmail)).length+' غير مقروءة':''}</span>
    </div>
    ${msgs.length===0?`<div class="empty">📭 لا توجد رسائل</div>`:
      msgs.map(m=>{
        const isUnread=!(m.readBy||[]).includes(m.pEmail);
        const isOpen=G.parentOpenMsgId===m.id;
        const isMine=m.fromId===m.pEmail;
        return `<div style="border:1.5px solid ${isUnread?'var(--royal)':'var(--border)'};border-radius:12px;margin-bottom:8px;overflow:hidden;transition:all .2s">
          <!-- Header (always visible) -->
          <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;cursor:pointer;background:${isOpen?'var(--bg2)':'var(--card-bg)'}"
            onclick="parentOpenMsg('${m.id}','${m.stuId}');G.parentPg='messages';render()">
            <div style="width:8px;height:8px;border-radius:50%;background:${isUnread?'var(--royal)':'transparent'};flex-shrink:0"></div>
            <div style="flex:1;min-width:0">
              <div style="font-size:.78rem;font-weight:${isUnread?800:600};color:${isMine?'var(--ok)':'var(--royal)'}">
                ${isMine?'📤 أنت':('🏫 '+x(senderLabel(m.fromId)))}
              </div>
              ${m.subject?`<div style="font-size:.82rem;font-weight:700;color:var(--text)">${x(m.subject)}</div>`:''}
              ${!isOpen?`<div style="font-size:.74rem;color:var(--text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${x(m.body.substring(0,70))}${m.body.length>70?'...':''}</div>`:''}
            </div>
            <div style="font-size:.68rem;color:var(--text3);flex-shrink:0;text-align:left">
              ${fmtT(m.time)}<br>
              <span style="color:${isOpen?'var(--royal)':'var(--text3)'}">${isOpen?'▲':'▼'}</span>
            </div>
          </div>
          <!-- Full body (expanded) -->
          ${isOpen?`
          <div style="padding:12px 14px;border-top:1px solid var(--border);background:var(--bg)">
            <div style="font-size:.84rem;color:var(--text);line-height:1.6;white-space:pre-wrap">${x(m.body)}</div>
            <div style="font-size:.7rem;color:var(--text3);margin-top:8px">⏰ ${new Date(m.time).toLocaleString('ar-SA')} — ${m.stuName}</div>
            <!-- Reply button (only for received messages, not sent by parent) -->
            ${!isMine?`<div style="margin-top:10px">
              <button class="btn b-p b-s" onclick="ppReplyMsg('${m.fromId}','${x(m.subject)}','${m.stuId}')">↩️ رد</button>
            </div>`:''}
          </div>`:''}
        </div>`;
      }).join('')}
  </div>`;
}

function ppReplyMsg(toEmail, origSubject, stuId){
  // Open compose in parent portal
  const replySubject='رد: '+(origSubject||'').replace(/^رد: /,'');
  const pEmail=parentEmail(stuId);
  // Create a quick reply message
  const replyBody=document.createElement('div');
  replyBody.innerHTML=`
    <div style="padding:16px">
      <div style="font-weight:800;font-size:.9rem;color:var(--royal);margin-bottom:10px">↩️ رد على الرسالة</div>
      <div style="font-size:.78rem;color:var(--text3);margin-bottom:8px">إلى: ${x(toEmail)}</div>
      <div style="font-size:.78rem;font-weight:600;margin-bottom:6px">${x(replySubject)}</div>
      <textarea id="ppInlineReplyBody" class="fi" style="width:100%;min-height:90px;resize:vertical;font-family:inherit" placeholder="اكتب ردك هنا..."></textarea>
      <div class="bgrp" style="margin-top:10px">
        <button class="btn b-p" style="flex:1" onclick="ppSendReply('${toEmail}','${x(replySubject)}','${stuId}')">📤 إرسال</button>
        <button class="btn b-o" onclick="G.parentOpenMsgId=null;render()">إلغاء</button>
      </div>
    </div>`;
  // Show inline reply box - update parentOpenMsgId to compose mode
  G.parentReplyTo={toEmail, subject:replySubject, stuId};
  G.parentPg='compose';
  render();
}

function ppSendReply(toEmail, subject, stuId){
  const body=((document.getElementById('ppComposeReplyBody')?.value || document.getElementById('ppInlineReplyBody')?.value)||'').trim();
  if(!body){showToast('⚠️ اكتب الرسالة أولاً','t-warn');return;}
  const pEmail=parentEmail(stuId);
  MSGS.push({
    id:'m'+(++MSG_ID_CTR),
    fromId:pEmail,
    toIds:[toEmail],
    toAll:false,
    subject:subject||'رد',
    body,
    time:new Date().toISOString(),
    readBy:[pEmail]
  });
  dbSave();
  addNotif('ok','✉️','أرسل ولي الأمر رداً على رسالتك');
  G.parentReplyTo=null;
  G.parentPg='messages';
  G.parentOpenMsgId=null;
  render();
  showToast('✅ تم إرسال ردك','t-ok');
}

function renderPPReports(acct,stus){
  return stus.map(s=>{
    const allRecs=RECS[s.id]||[];
    const stuId=s.id;
    const period=G.ppRepPeriod[stuId]||"all";
    const fromVal=G.ppRepFrom[stuId]||"";
    const toVal=G.ppRepTo[stuId]||"";

    // ── Date filter logic ──
    const filterRecs=(recs)=>{
      if(period==="all") return recs;
      const now=new Date(); now.setHours(23,59,59,999);
      if(period==="custom"){
        const from=fromVal?new Date(fromVal):null;
        const to=toVal?new Date(toVal):null;
        if(to) to.setHours(23,59,59,999);
        return recs.filter(r=>{
          const d=new Date(r.d);
          if(from&&d<from) return false;
          if(to&&d>to) return false;
          return true;
        });
      }
      const daysMap={week:7,month:30,"3m":90,"6m":180,"12m":365};
      const days=daysMap[period]||0;
      if(!days) return recs;
      const start=new Date(); start.setDate(start.getDate()-days); start.setHours(0,0,0,0);
      return recs.filter(r=>new Date(r.d)>=start&&new Date(r.d)<=now);
    };

    const filtRecs=filterRecs(allRecs).slice().sort((a,b)=>new Date(b.d)-new Date(a.d));
    const pr=filtRecs.filter(r=>r.s==="حاضر").length;
    const ab=filtRecs.filter(r=>r.s==="غائب بدون عذر").length;
    const ex=filtRecs.filter(r=>r.s==="غائب بعذر").length;
    const la=filtRecs.filter(r=>r.s==="متأخر").length;
    const tot=filtRecs.length;
    const attPct=tot>0?Math.round(pr/tot*100):s.att;
    const pc=attPct>=90?"var(--ok)":attPct>=75?"var(--warn)":"var(--err)";

    // Period label
    const periodLabel={all:"الكل",week:"آخر أسبوع",month:"آخر شهر","3m":"آخر 3 أشهر","6m":"آخر 6 أشهر","12m":"آخر سنة",custom:"مخصص"}[period]||"الكل";

    // Period tab button
    const pBtn=(v,l)=>`<button
      onclick="G.ppRepPeriod['${stuId}']='${v}';render()"
      style="padding:5px 11px;border-radius:16px;font-size:.72rem;font-weight:700;border:none;cursor:pointer;
      white-space:nowrap;transition:all .16s;
      background:${period===v?'var(--royal)':'var(--bg2)'};color:${period===v?'#fff':'var(--text2)'}">
      ${l}
    </button>`;

    return `<div class="pp-stu-card">
      <!-- Header -->
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
        <div class="av" style="width:44px;height:44px;background:linear-gradient(135deg,var(--royal),var(--royal-l));font-size:.88rem;flex-shrink:0">${ini(s.name)}</div>
        <div>
          <div style="font-weight:800;font-size:.95rem;color:var(--royal)">${x(s.name)}</div>
          <div style="font-size:.74rem;color:var(--text3)">الفصل ${s.cls} — ${x(s.grade)}</div>
        </div>
        <span style="margin-right:auto;font-size:.72rem;font-weight:700;color:${pc}">${attPct}%</span>
      </div>

      <!-- Period filter tabs -->
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px;padding:8px;background:var(--bg);border-radius:10px">
        <span style="font-size:.7rem;font-weight:700;color:var(--text3);line-height:26px;flex-shrink:0">📅</span>
        ${pBtn("all","الكل")}
        ${pBtn("week","أسبوع")}
        ${pBtn("month","شهر")}
        ${pBtn("3m","3 أشهر")}
        ${pBtn("6m","6 أشهر")}
        ${pBtn("12m","سنة")}
        ${pBtn("custom","مخصص 🗓️")}
      </div>

      <!-- Custom date range -->
      ${period==="custom"?`
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;padding:10px;background:var(--bg2);border-radius:9px;align-items:center">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <label style="font-size:.72rem;font-weight:700;color:var(--text2)">من:</label>
          <input type="date" class="fi"
            style="padding:5px 9px;width:auto;font-size:.78rem"
            value="${x(fromVal)}"
            onchange="G.ppRepFrom['${stuId}']=this.value;render()">
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <label style="font-size:.72rem;font-weight:700;color:var(--text2)">إلى:</label>
          <input type="date" class="fi"
            style="padding:5px 9px;width:auto;font-size:.78rem"
            value="${x(toVal)}"
            onchange="G.ppRepTo['${stuId}']=this.value;render()">
        </div>
        ${fromVal||toVal?`<button onclick="G.ppRepFrom['${stuId}']='';G.ppRepTo['${stuId}']='';render()"
          style="padding:4px 9px;border-radius:7px;border:none;background:#ffebee;color:var(--err);font-size:.72rem;font-weight:700;cursor:pointer">✕ مسح</button>`:""}
      </div>`:""}

      <!-- Stats summary -->
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;margin-bottom:12px">
        ${[
          {l:"حاضر",v:pr,c:"var(--ok)",i:"✅"},
          {l:"غائب",v:ab,c:"var(--err)",i:"❌"},
          {l:"بعذر",v:ex,c:"var(--warn)",i:"📋"},
          {l:"متأخر",v:la,c:"#1565c0",i:"⏰"},
        ].map(r=>`<div style="background:var(--bg);border-radius:9px;padding:10px 8px;text-align:center">
          <div style="font-size:1.3rem;font-weight:900;color:${r.c}">${r.v}</div>
          <div style="font-size:.66rem;color:var(--text3);margin-top:2px">${r.i} ${r.l}</div>
        </div>`).join("")}
      </div>

      <!-- Attendance bar -->
      <div style="margin-bottom:4px">${pb(attPct)}</div>
      <div style="display:flex;justify-content:space-between;font-size:.76rem;margin-bottom:12px">
        <span style="color:var(--text3)">نسبة الحضور${period!=="all"?" ("+periodLabel+")":""}</span>
        <strong style="color:${pc}">${attPct}%</strong>
      </div>

      <!-- Records count -->
      <div style="font-size:.72rem;color:var(--text3);margin-bottom:10px">
        عرض <strong style="color:var(--royal)">${filtRecs.length}</strong> سجل
        ${period!=="all"?`من أصل ${allRecs.length}`:""}
        ${fromVal&&period==="custom"?`· من: <strong>${fromVal}</strong>`:""}
        ${toVal&&period==="custom"?`· إلى: <strong>${toVal}</strong>`:""}
      </div>

      <!-- Detailed records table -->
      ${filtRecs.length===0?`
        <div style="text-align:center;padding:20px;color:var(--text3);background:var(--bg);border-radius:10px;font-size:.82rem">
          📭 لا توجد سجلات في هذه الفترة
        </div>
      `:`
      <div style="overflow-x:auto;border-radius:10px;border:1px solid var(--border)">
        <table style="width:100%;border-collapse:collapse;font-size:.78rem">
          <thead>
            <tr style="background:var(--bg2)">
              <th style="padding:9px 12px;text-align:right;font-weight:800;color:var(--royal);white-space:nowrap">📅 التاريخ</th>
              <th style="padding:9px 12px;text-align:right;font-weight:800;color:var(--royal)">الحالة</th>
            </tr>
          </thead>
          <tbody>
            ${filtRecs.map((r,i)=>`
              <tr style="border-top:1px solid var(--border);background:${i%2===0?'transparent':'var(--bg)'}">
                <td style="padding:9px 12px;direction:ltr;text-align:right;font-weight:600;color:var(--text2)">${r.d}</td>
                <td style="padding:9px 12px"><span class="sb ${scls(r.s)}">${sem(r.s)} ${x(r.s)}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>`}

      <!-- Export button -->
      <div class="bgrp" style="margin-top:12px">
        <button class="btn b-p b-s" style="flex:1"
          onclick="exportParentReportPDF('${stuId}','${period}','${fromVal}','${toVal}')">
          📤 تصدير PDF
        </button>
        <button class="btn b-o b-s"
          onclick="exportParentReportXLSX('${stuId}','${period}','${fromVal}','${toVal}')">
          📊 Excel
        </button>
      </div>
    </div>`;
  }).join('');
}

function _ppFilterRecs(stuId, period, fromVal, toVal){
  const allRecs=RECS[stuId]||[];
  if(period==="all") return allRecs.slice().sort((a,b)=>new Date(b.d)-new Date(a.d));
  const now=new Date(); now.setHours(23,59,59,999);
  if(period==="custom"){
    const from=fromVal?new Date(fromVal):null;
    const to=toVal?new Date(toVal):null;
    if(to) to.setHours(23,59,59,999);
    return allRecs.filter(r=>{
      const d=new Date(r.d);
      if(from&&d<from) return false;
      if(to&&d>to) return false;
      return true;
    }).sort((a,b)=>new Date(b.d)-new Date(a.d));
  }
  const daysMap={week:7,month:30,"3m":90,"6m":180,"12m":365};
  const days=daysMap[period]||0;
  if(!days) return allRecs.slice().sort((a,b)=>new Date(b.d)-new Date(a.d));
  const start=new Date(); start.setDate(start.getDate()-days); start.setHours(0,0,0,0);
  return allRecs.filter(r=>new Date(r.d)>=start&&new Date(r.d)<=now).sort((a,b)=>new Date(b.d)-new Date(a.d));
}

function exportParentReportPDF(stuId, period, fromVal, toVal) {
  try {
    const stu=STUS.find(s=>s.id===stuId); if(!stu)return;
    let recs=RECS[stuId]||[];

    if(period==="custom"){
      const fv=fromVal?new Date(fromVal):null;
      const tv=toVal?new Date(toVal):null;
      if(tv) tv.setHours(23,59,59,999);
      recs=recs.filter(r=>{
        const d=new Date(r.d);
        if(fv&&d<fv) return false;
        if(tv&&d>tv) return false;
        return true;
      });
    } else if(period!=="all"){
      const m={week:7,month:30,"3m":90,"6m":180,"12m":365};
      const cutoff=new Date(); cutoff.setDate(cutoff.getDate()-(m[period]||30));
      recs=recs.filter(r=>new Date(r.d)>=cutoff);
    }

    recs.sort((a,b)=>new Date(b.d)-new Date(a.d));
    let pr=0,ab=0,ex=0,la=0;
    recs.forEach(r=>{if(r.s==='حاضر')pr++;else if(r.s==='غائب بعذر')ex++;else if(r.s==='غائب بدون عذر')ab++;else if(r.s==='متأخر')la++;});
    const tot=pr+ab+ex+la;
    const attPct=tot>0?Math.round((pr+(la*0.5))/tot*100):0;

    const container = document.createElement('div');
    container.className = 'pdf-container';
    container.innerHTML = `
      <div class="pdf-header">
        <h2>الملف الشخصي لحضور الطالب</h2>
        <p>${x(stu.name)} | رقم الهوية: ${stu.id} | الفصل: ${stu.cls}</p>
      </div>

      <div class="pr-stats">
        <div class="pr-stat" style="background:#2e7d32"><strong>حاضر</strong><br><span style="font-size:18px">${pr}</span></div>
        <div class="pr-stat" style="background:#c62828"><strong>غائب بدون عذر</strong><br><span style="font-size:18px">${ab}</span></div>
        <div class="pr-stat" style="background:#f57c00"><strong>غائب بعذر</strong><br><span style="font-size:18px">${ex}</span></div>
        <div class="pr-stat" style="background:#1565c0"><strong>متأخر</strong><br><span style="font-size:18px">${la}</span></div>
      </div>

      <div class="pr-bar-bg">
        <div class="pr-bar-fg" style="width:${attPct}%;background:${attPct>=90?'#00897b':attPct>=75?'#f57c00':'#c62828'}">${attPct}% نسبة الحضور</div>
      </div>

      ${recs.length > 0 ? `
      <table class="pdf-table">
        <thead>
          <tr><th>#</th><th>التاريخ</th><th>اليوم</th><th>الحالة</th></tr>
        </thead>
        <tbody>
          ${recs.map((r,i)=>`<tr>
            <td>${i+1}</td>
            <td dir="ltr">${r.d}</td>
            <td>${new Date(r.d).toLocaleDateString('ar-EG',{weekday:'long'})}</td>
            <td style="color:${r.s==='حاضر'?'#2e7d32':r.s.includes('بدون')?'#c62828':r.s==='متأخر'?'#1565c0':'#f57c00'};font-weight:bold">${r.s}</td>
          </tr>`).join('')}
        </tbody>
      </table>` : '<div style="text-align:center;color:#78909c;padding:20px;">لا توجد سجلات في هذه الفترة</div>'}

      <div class="pdf-footer">تاريخ الإصدار: ${new Date().toLocaleDateString('ar-SA')}</div>
    `;

    const opt = {
      margin: [10, 10],
      filename: `student-profile-${stuId}-${new Date().toISOString().slice(0,10)}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    showToast('⏳ جاري تصدير التقرير...', 't-info');
    html2pdf().set(opt).from(container).save().then(() => showToast('✅ تم التصدير', 't-ok'));
  } catch(e) { showToast('❌ فشل التصدير: '+e.message, 't-err'); }
}

function exportParentReportXLSX(stuId, period, fromVal, toVal){
  try{
    const s=STUS.find(z=>z.id===stuId);if(!s)return;
    const wb=XLSX.utils.book_new();
    const filtRecs=_ppFilterRecs(stuId, period||'all', fromVal||'', toVal||'');
    const periodLabels={all:'الكل',week:'آخر أسبوع',month:'آخر شهر','3m':'آخر 3 أشهر','6m':'آخر 6 أشهر','12m':'آخر سنة',custom:'مخصص'};
    const periodLabel=periodLabels[period]||'الكل';

    // Sheet 1: Records
    const data=[
      ['تقرير حضور الطالب',''],
      ['الاسم',s.name],
      ['الفصل',s.cls],
      ['رقم الهوية',s.id],
      ['نسبة الحضور الإجمالية',s.att+'%'],
      ['الفترة',periodLabel+(period==='custom'&&fromVal?' من: '+fromVal:'')+(period==='custom'&&toVal?' إلى: '+toVal:'')],
      ['تاريخ التصدير',new Date().toLocaleDateString('ar-SA')],
      ['',''],
      ['إجمالي السجلات',filtRecs.length],
      ['حاضر',filtRecs.filter(r=>r.s==='حاضر').length],
      ['غائب بدون عذر',filtRecs.filter(r=>r.s==='غائب بدون عذر').length],
      ['غائب بعذر',filtRecs.filter(r=>r.s==='غائب بعذر').length],
      ['متأخر',filtRecs.filter(r=>r.s==='متأخر').length],
      ['نسبة الحضور للفترة',(filtRecs.length>0?Math.round(filtRecs.filter(r=>r.s==='حاضر').length/filtRecs.length*100):s.att)+'%'],
      ['',''],
      ['التاريخ','اليوم','الحالة'],
      ...filtRecs.map(r=>[r.d, new Date(r.d).toLocaleDateString('ar-SA',{weekday:'long'}), r.s])
    ];
    const ws=XLSX.utils.aoa_to_sheet(data);
    ws['!cols']=[{wch:22},{wch:30}];
    XLSX.utils.book_append_sheet(wb,ws,'التقرير');
    XLSX.writeFile(wb,`تقرير-${s.name.replace(/\s/g,'-')}-${periodLabel}.xlsx`);
    showToast('✅ تم تصدير Excel ('+filtRecs.length+' سجل)','t-ok');
  }catch(e){showToast('❌ فشل: '+e.message,'t-err');}
}

function pgScAlert(){
  const mySchool2=SCHOOLS.find(s=>s.id===G.user?.sId)||SCHOOLS[0];
  const absThreshold=mySchool2?.absThreshold||10;
  const alS=STUS.filter(s=>s.abs>=absThreshold);
  return `<div class="al al-i" style="margin-bottom:16px"><span class="al-icon">ℹ️</span><div class="al-text"><div class="al-bold">معيار التنبيه: تجاوز 10 أيام غياب في الفصل</div></div></div>
    ${alS.length===0?`<div class="card"><div class="empty">🎉 لا توجد تنبيهات حالياً</div></div>`:alS.map(s=>`<div class="card" style="margin-bottom:12px;border-right:4px solid var(--err)">
      <div class="flex-b" style="flex-wrap:wrap;gap:11px">
        <div class="flex"><div class="av av44 av-b">${ini(s.name)}</div><div><div style="font-weight:800;color:var(--royal)">${x(s.name)}</div><div class="cs">الفصل: ${s.cls} — ${s.id}</div><div class="flex" style="margin-top:6px;gap:12px;flex-wrap:wrap"><span style="font-size:.76rem;color:var(--err);font-weight:700">❌ ${s.abs} يوم</span><span style="font-size:.76rem;color:var(--warn);font-weight:700">📊 ${s.att}%</span><span class="sb ${scls(s.status)}">${sem(s.status)} ${x(s.status)}</span></div></div></div>
        <div class="bgrp"><button class="btn b-p b-s" onclick="quickMsgParent('${s.id}')">📤 رسالة لولي الأمر</button><button class="btn b-g b-s" onclick="G.attLogQ='${s.id}';G.attLogCls='all';G.attLogPeriod='all';setpg('attendance')">📋 السجل</button></div>
      </div>
    </div>`).join("")}`;
}

/* ══ 8. TEACHER PAGES ════════════════════════════════════ */

function rTeacher(pb){
  const p={dashboard:pgTeaHome,"take-attendance":pgTeaAtt,"qr-scanner":pgQRScanner,
    schedule:()=>pgSchedule(true),calendar:pgCalendar,history:pgTeaHist,badges:pgTeaBadge,messages:pgMessages,profile:pgUserProfile};
  pb.innerHTML=(p[G.pg]||pgTeaHome)();
  if(G.pg==="take-attendance")bindAtt();
  if(G.pg==="qr-scanner")setTimeout(initQRCards,100);
}
function pgTeaHome(){
  const myClasses=G.user.classes||["5A","6B"];
  const ms=STUS.filter(s=>myClasses.includes(s.cls));
  const clsCount=myClasses.length;
  return `<div class="sgrid">${sc("🎒","si-b",ms.length,"طلابي","","")}${sc("✅","si-g",ms.filter(s=>s.status==="حاضر").length,"حاضر اليوم","","")}${sc("❌","si-r",ms.filter(s=>s.status!=="حاضر").length,"غائب اليوم","","")}${sc("🏫","si-p",clsCount,"فصولي","","")}</div>
    <div class="card"><div class="ch"><div class="ct">حالة طلابي اليوم</div><button class="btn b-p b-s" onclick="setpg('take-attendance')">✅ تسجيل الحضور</button></div>
    ${ms.length===0?`<div class="empty">لا يوجد طلاب في فصولك المسندة (${myClasses.join('، ')||'لا يوجد'})</div>`:`
    <div class="att-list">${ms.map(s=>`<div class="att-row"><div class="att-info"><div class="av av36 av-b">${ini(s.name)}</div><div><div class="att-name">${x(s.name)}</div><div class="att-id">${s.id} · ${s.cls}</div></div></div><span class="sb ${scls(s.status)}">${sem(s.status)} ${x(s.status)}</span><span style="font-size:.7rem;color:${s.abs>=10?'var(--err)':'var(--text3)'};margin-right:4px" title="أيام الغياب">${s.abs>0?'غياب: '+s.abs:''}</span></div>`).join("")}</div>`}
    </div>`;
}
function buildStats(stuList, inp){
  const total=stuList.length;
  const pres=stuList.filter(s=>inp[s.id]==="حاضر").length;
  const absEx=stuList.filter(s=>inp[s.id]==="غائب بعذر").length;
  const absNo=stuList.filter(s=>inp[s.id]==="غائب بدون عذر"||inp[s.id]==="غائب").length;
  const late=stuList.filter(s=>inp[s.id]==="متأخر").length;
  const marked=pres+absEx+absNo+late;
  const allPr=total>0&&stuList.every(s=>inp[s.id]==="حاضر");
  const allAb=total>0&&stuList.every(s=>inp[s.id]==="غائب"||inp[s.id]==="غائب بدون عذر");
  const allAbEx=total>0&&stuList.every(s=>inp[s.id]==="غائب بعذر");
  const allLa=total>0&&stuList.every(s=>inp[s.id]==="متأخر");
  return {total,marked,pres,absEx,absNo,late,allPr,allAb,allAbEx,allLa,remaining:total-marked};
}
function attStats(){
  return buildStats(STUS.filter(s=>s.cls===G.tCls), G.attInp);
}
function adStats(){
  const stuList = G.adCls==="all" ? STUS : STUS.filter(s=>s.cls===G.adCls);
  return buildStats(stuList, G.adAttInp);
}

function buildAttPage({title, stuList, inp, clsVal, clsOpts, onClsChange, onSave, onBulk, onClear, onRowChange, prefix, saved, savedStats}){
  if(!stuList||stuList.length===0){
    return `<div class="card"><div class="ch"><div class="ct">${title}</div></div><div class="empty" style="padding:40px">📭 لا يوجد طلاب في هذا الفصل. أضف طلاباً من صفحة <a onclick="setpg('students')" style="color:var(--royal);cursor:pointer">الطلاب</a></div></div>`;
  }
  const st=buildStats(stuList, inp);
  const pct=st.total>0?Math.round((st.marked/st.total)*100):0;
  const progColor=pct===100?"var(--ok)":pct>=50?"var(--warn)":"var(--err)";
  const rowColor=c=>c==="حاضر"?"#f0faf4":c==="غائب"?"#fff5f5":c==="غائب بعذر"?"#fff8e1":c==="متأخر"?"#f0f4ff":"";
  const circleColor=c=>c==="حاضر"?"#2e7d32":c==="غائب"?"var(--err)":c==="غائب بعذر"?"#e65100":c==="متأخر"?"#1565c0":"#ccc";

  return `<div class="card">
    <div class="ch" style="margin-bottom:14px">
      <div>
        <div class="ct">${title}</div>
        <div class="cs" style="margin-top:2px">اليوم: ${new Date().toLocaleDateString("ar-SA")}</div>
      </div>
      <select style="padding:6px 14px;border-radius:20px;border:1.5px solid #e0e0e0;font-family:inherit;font-size:.8rem;outline:none;background:#fff;cursor:pointer" onchange="${onClsChange}(this.value)">
        ${clsOpts.map(o=>`<option value="${o.v}" ${clsVal===o.v?"selected":""}>${o.l}</option>`).join("")}
      </select>
    </div>

    <!-- Progress -->
    <div style="background:var(--bg2);border-radius:12px;padding:14px 16px;margin-bottom:14px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;flex-wrap:wrap;gap:6px">
        <span style="font-size:.82rem;font-weight:700;color:var(--text2)">تقدم التسجيل</span>
        <span style="font-size:.82rem;font-weight:800;color:${progColor}">${st.marked} / ${st.total} طالب (${pct}%)</span>
      </div>
      <div style="height:8px;background:#d0d4f0;border-radius:4px;overflow:hidden">
        <div style="height:100%;width:${pct}%;background:${progColor};border-radius:4px;transition:width .4s ease"></div>
      </div>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:5px;background:#e8f5e9;border-radius:8px;padding:4px 10px"><span>✅</span><span style="font-size:.75rem;font-weight:700;color:#2e7d32">حاضر: <strong id="${prefix}CntPr">${st.pres}</strong></span></div>
        <div style="display:flex;align-items:center;gap:5px;background:#ffebee;border-radius:8px;padding:4px 10px"><span>❌</span><span style="font-size:.75rem;font-weight:700;color:var(--err)">غائب: <strong id="${prefix}CntAb">${st.absNo}</strong></span></div>
        <div style="display:flex;align-items:center;gap:5px;background:#fff3e0;border-radius:8px;padding:4px 10px"><span>📋</span><span style="font-size:.75rem;font-weight:700;color:#e65100">بعذر: <strong id="${prefix}CntEx">${st.absEx}</strong></span></div>
        <div style="display:flex;align-items:center;gap:5px;background:#e3f2fd;border-radius:8px;padding:4px 10px"><span>⏰</span><span style="font-size:.75rem;font-weight:700;color:#1565c0">متأخر: <strong id="${prefix}CntLa">${st.late}</strong></span></div>
        ${st.remaining>0?`<div style="display:flex;align-items:center;gap:5px;background:#f3e5f5;border-radius:8px;padding:4px 10px"><span>⏳</span><span style="font-size:.75rem;font-weight:700;color:#7b1fa2">لم يُسجَّل: <strong>${st.remaining}</strong></span></div>`:""}
      </div>
    </div>

    <!-- Bulk bar -->
    <div style="background:#fff;border:1.5px solid #e8eaf6;border-radius:12px;padding:11px 14px;margin-bottom:14px">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:.8rem;font-weight:700;color:var(--text2)">
          <input type="checkbox" id="${prefix}SelAll" style="width:15px;height:15px" onchange="toggleAllAttSel('${prefix}',this)">
          تحديد الكل
        </label>
        <span id="${prefix}SelCount" style="font-size:.74rem;background:var(--bg2);color:var(--text3);border-radius:10px;padding:2px 9px">الكل</span>
        <button id="${prefix}SelClearBtn" class="btn b-o b-s" style="font-size:.72rem;padding:3px 10px;display:none" onclick="clearAttSel('${prefix}')">✕ إلغاء التحديد</button>
        <span style="font-size:.76rem;font-weight:700;color:var(--text2);margin-right:auto">⚡ تطبيق على:</span>
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap">
        <button class="btn b-s att-bulk-btn" data-pfx="${prefix}" data-val="حاضر" style="background:${st.allPr?"#2e7d32":"#e8f5e9"};color:${st.allPr?"#fff":"#2e7d32"};border:1.5px solid ${st.allPr?"#2e7d32":"#a5d6a7"};font-weight:700" onclick="${onBulk}('حاضر')">✅ الكل حاضر${st.allPr?" ✓":""}</button>
        <button class="btn b-s att-bulk-btn" data-pfx="${prefix}" data-val="غائب" style="background:${st.allAb?"var(--err)":"#ffebee"};color:${st.allAb?"#fff":"var(--err)"};border:1.5px solid ${st.allAb?"var(--err)":"#ef9a9a"};font-weight:700" onclick="${onBulk}('غائب')">❌ الكل غائب${st.allAb?" ✓":""}</button>
        <button class="btn b-s att-bulk-btn" data-pfx="${prefix}" data-val="غائب بعذر" style="background:${st.allAbEx?"#e65100":"#fff3e0"};color:${st.allAbEx?"#fff":"#e65100"};border:1.5px solid ${st.allAbEx?"#e65100":"#ffcc80"};font-weight:700" onclick="${onBulk}('غائب بعذر')">📋 الكل بعذر${st.allAbEx?" ✓":""}</button>
        <button class="btn b-s att-bulk-btn" data-pfx="${prefix}" data-val="متأخر" style="background:${st.allLa?"#1565c0":"#e3f2fd"};color:${st.allLa?"#fff":"#1565c0"};border:1.5px solid ${st.allLa?"#1565c0":"#90caf9"};font-weight:700" onclick="${onBulk}('متأخر')">⏰ الكل متأخر${st.allLa?" ✓":""}</button>
        <button class="btn b-o b-s" onclick="${onClear}()">🗑️ مسح الكل</button>
      </div>
    </div>

    ${saved?`<div class="al al-i" style="margin-bottom:13px;animation:su .3s ease"><span>✅</span><div class="al-text"><strong>تم الحفظ! (${savedStats.pres} حاضر، ${savedStats.absNo} غائب، ${savedStats.absEx} بعذر، ${savedStats.late} متأخر)</strong></div></div>`:""}

    <div class="att-list" id="${prefix}AttList">
      ${stuList.map((s,idx)=>{
        const c=inp[s.id]||"";
        return `<div class="att-row" id="${prefix}Row-${s.id}" style="${rowColor(c)?"background:"+rowColor(c)+";":""}">
          <div class="att-info">
            <input type="checkbox" class="cb-att-sel" data-pfx="${prefix}" data-id="${s.id}" style="width:16px;height:16px;flex-shrink:0;cursor:pointer;margin-left:4px" ${(G.attSel[prefix]||{})[s.id]?"checked":""} onchange="toggleAttSel('${prefix}','${s.id}',this.checked)">
            <div style="width:22px;height:22px;border-radius:50%;background:${circleColor(c)};display:flex;align-items:center;justify-content:center;font-size:.52rem;color:#fff;font-weight:900;flex-shrink:0">${idx+1}</div>
            <div class="av av36 av-b">${ini(s.name)}</div>
            <div><div class="att-name">${x(s.name)}</div><div class="att-id">${s.id}${s.cls&&clsVal==="all"?` · ${s.cls}`:""}</div></div>
          </div>
          <div class="att-opts">
            <button class="aopt${c==="حاضر"?" pr":""}" data-p="${prefix}" data-s="${s.id}" data-v="حاضر">✅ حاضر</button>
            <button class="aopt${c==="غائب"?" ab":""}" data-p="${prefix}" data-s="${s.id}" data-v="غائب">❌ غائب</button>
            <button class="aopt${c==="غائب بعذر"?" ex":""}" data-p="${prefix}" data-s="${s.id}" data-v="غائب بعذر">📋 بعذر</button>
            <button class="aopt${c==="متأخر"?" la":""}" data-p="${prefix}" data-s="${s.id}" data-v="متأخر">⏰ متأخر</button>
          </div>
        </div>`;
      }).join("")}
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:16px;padding-top:13px;border-top:1px solid #f0f0f0;flex-wrap:wrap;gap:10px">
      <div style="font-size:.76rem;color:${pct===100?"var(--ok)":"var(--warn)"};font-weight:600">
        ${pct===100?"✅ اكتمل التسجيل — جاهز للحفظ":"⚠️ متبقٍ "+st.remaining+" طالب"}
      </div>
      <button class="btn b-p" onclick="${onSave}()" ${pct===0?"style='opacity:.5;cursor:not-allowed'":""}>💾 حفظ السجل</button>
    </div>
  </div>`;
}

/* ── TEACHER ATTENDANCE PAGE ── */
function pgTeaAtt(){
  const myClasses=G.user.classes||["5A","6B"];
  // Ensure tCls is one of teacher's classes
  if(!myClasses.includes(G.tCls)&&myClasses.length) G.tCls=myClasses[0];
  const ms=STUS.filter(s=>s.cls===G.tCls);
  const st=attStats();
  const clsOpts=myClasses.map(c=>({v:c,l:`📚 الفصل ${c}`}));
  return buildAttPage({
    title:"✅ تسجيل حضور الحصة",
    stuList:ms, inp:G.attInp,
    clsVal:G.tCls, clsOpts,
    onClsChange:"teaChangeCls", onSave:"saveA", onBulk:"bulkSet", onClear:"bulkClear",
    onRowChange:"updateAttUI", prefix:"tea",
    saved:G.attOk, savedStats:st
  });
}
function teaChangeCls(v){G.tCls=v;G.attInp={};setpg("take-attendance")}

const rowBg=c=>c==="حاضر"?"#f0faf4":c==="غائب"?"#fff5f5":c==="غائب بعذر"?"#fff8e1":c==="متأخر"?"#f0f4ff":"";
const circClr=c=>c==="حاضر"?"#2e7d32":c==="غائب"?"var(--err)":c==="غائب بعذر"?"#e65100":c==="متأخر"?"#1565c0":"#ccc";
const optCls=c=>({حاضر:" pr",غائب:" ab","غائب بعذر":" ex",متأخر:" la"})[c]||"";

function bindAtt(){
  setTimeout(()=>{
    const container=document.getElementById("pBody");
    if(!container) return;
    if(container._attHandler) container.removeEventListener("click",container._attHandler);
    container._attHandler=function(e){
      const b=e.target.closest(".aopt");
      if(!b) return;
      const sid=b.dataset.s, val=b.dataset.v, pfx=b.dataset.p||"tea";
      if(!sid||!val) return;
      const inp=pfx==="ad"?G.adAttInp:G.attInp;
      if(inp[sid]===val){delete inp[sid];}else{inp[sid]=val;}
      updateRowUI(pfx,sid,inp);
    };
    container.addEventListener("click",container._attHandler);
  },60);
}

function updateRowUI(pfx, sid, inp){
  const c=inp[sid]||"";
  const row=document.getElementById(pfx+"Row-"+sid);
  if(row){
    row.style.background=rowBg(c);
    const circle=row.querySelector("div[style*='border-radius:50%']");
    if(circle)circle.style.background=circClr(c);
    row.querySelectorAll(".aopt").forEach(btn=>{
      btn.className="aopt"+optCls(btn.dataset.v===c?c:"");
    });
  }
  // refresh counters for that prefix
  refreshCounters(pfx, inp);
}

function refreshCounters(pfx, inp){
  const stuList = pfx==="ad"
    ? (G.adCls==="all"?STUS:STUS.filter(s=>s.cls===G.adCls))
    : STUS.filter(s=>s.cls===G.tCls);
  const st=buildStats(stuList, inp);
  const get=id=>document.getElementById(id);
  if(get(pfx+"CntPr"))get(pfx+"CntPr").textContent=st.pres;
  if(get(pfx+"CntAb"))get(pfx+"CntAb").textContent=st.absNo;
  if(get(pfx+"CntEx"))get(pfx+"CntEx").textContent=st.absEx;
  if(get(pfx+"CntLa"))get(pfx+"CntLa").textContent=st.late;
}

function bulkSet(val){
  const list=STUS.filter(s=>s.cls===G.tCls);
  const sel=G.attSel['tea']||{};
  const targets=Object.keys(sel).length>0?list.filter(s=>sel[s.id]):list;
  targets.forEach(s=>{G.attInp[s.id]=val;});
  setpg("take-attendance");
}
function bulkClear(){ G.attInp={}; G.attSel['tea']=({}); setpg("take-attendance"); }
function saveA(){
  const st=attStats();
  if(st.marked===0){showToast('لم يتم تسجيل أي حالة بعد!','t-warn');return;}
  // Persist attendance to RECS history and update student stats
  const today=new Date().toISOString().slice(0,10);
  const cls=G.tCls;
  STUS.filter(s=>s.cls===cls).forEach(s=>{
    const rawStatus=G.attInp[s.id];
    if(!rawStatus) return;
    const status=rawStatus==="غائب"?"غائب بدون عذر":rawStatus;
    if(!RECS[s.id]) RECS[s.id]=[];
    // Remove existing entry for today
    RECS[s.id]=RECS[s.id].filter(r=>r.d!==today);
    RECS[s.id].unshift({d:today,s:status});
    // Update student stats
    const allRecs=RECS[s.id];
    const pr=allRecs.filter(r=>r.s==="حاضر").length;
    s.abs=allRecs.filter(r=>r.s==="غائب بدون عذر"||r.s==="غائب بعذر").length;
    s.att=allRecs.length>0?Math.round(pr/allRecs.length*100):100;
    s.status=status;
  });

  // Update school-level att% from live STUS data
  const mySchForAtt=SCHOOLS.find(s=>s.id===G.user?.sId);
  if(mySchForAtt){
    const schStus=STUS.filter(s=>(mySchForAtt.classes||[]).includes(s.cls)||mySchForAtt.classes.length===0);
    if(schStus.length) mySchForAtt.att=parseFloat((schStus.reduce((a,s)=>a+s.att,0)/schStus.length).toFixed(1));
  }
  dbSave();
  const _nk=`att_saved_${cls}_${new Date().toISOString().slice(0,10)}`;
  if(!NOTIFS.find(n=>n._ref===_nk)){const _n=addNotif('ok','✅',`تم حفظ حضور ${cls}: ${st.pres} حاضر، ${st.absNo+st.absEx} غياب`);if(_n)_n._ref=_nk;}
  G.attOk=true; setpg("take-attendance"); setTimeout(()=>{G.attOk=false;},4000);
}
function updateAttUI(sid){ updateRowUI("tea",sid,G.attInp); }

function adBulkSet(val){
  const list=G.adCls==="all"?STUS:STUS.filter(s=>s.cls===G.adCls);
  const sel=G.attSel['ad']||{};
  const targets=Object.keys(sel).length>0?list.filter(s=>sel[s.id]):list;
  targets.forEach(s=>{G.adAttInp[s.id]=val;});
  setpg("admin-attendance");
}
function adBulkClear(){ G.adAttInp={}; G.attSel['ad']=({}); setpg("admin-attendance"); }
function adChangeCls(v){ G.adCls=v; G.adAttInp={}; setpg("admin-attendance"); }
function saveAdA(){
  const st=adStats();
  if(st.marked===0){showToast('لم يتم تسجيل أي حالة بعد!','t-warn');return;}
  const today=new Date().toISOString().slice(0,10);
  const stuList=G.adCls==="all"?STUS:STUS.filter(s=>s.cls===G.adCls);
  stuList.forEach(s=>{
    const rawStatus=G.adAttInp[s.id];
    if(!rawStatus) return;
    const status=rawStatus==="غائب"?"غائب بدون عذر":rawStatus;
    if(!RECS[s.id]) RECS[s.id]=[];
    RECS[s.id]=RECS[s.id].filter(r=>r.d!==today);
    RECS[s.id].unshift({d:today,s:status});
    const allRecs=RECS[s.id];
    const pr=allRecs.filter(r=>r.s==="حاضر").length;
    s.abs=allRecs.filter(r=>r.s==="غائب بدون عذر"||r.s==="غائب بعذر").length;
    s.att=allRecs.length>0?Math.round(pr/allRecs.length*100):100;
    s.status=status;
  });

  // Update school-level att% from live STUS data
  const mySchForAtt=SCHOOLS.find(s=>s.id===G.user?.sId);
  if(mySchForAtt){
    const schStus=STUS.filter(s=>(mySchForAtt.classes||[]).includes(s.cls)||mySchForAtt.classes.length===0);
    if(schStus.length) mySchForAtt.att=parseFloat((schStus.reduce((a,s)=>a+s.att,0)/schStus.length).toFixed(1));
  }
  dbSave();
  const _nk2=`adatt_saved_${G.adCls}_${new Date().toISOString().slice(0,10)}`;
  if(!NOTIFS.find(n=>n._ref===_nk2)){const _n2=addNotif('ok','📝',`تم حفظ الحضور اليومي: ${st.pres} حاضر، ${st.absNo+st.absEx} غياب`);if(_n2)_n2._ref=_nk2;}
  G.adAttOk=true; setpg("admin-attendance"); setTimeout(()=>{G.adAttOk=false;},4000);
}

function pgAdAtt(){
  const classes=[...new Set(STUS.map(s=>s.cls))].sort();
  const stuList = G.adCls==="all" ? STUS : STUS.filter(s=>s.cls===G.adCls);
  const st=adStats();
  const clsOpts=[{v:"all",l:"📚 جميع الفصول"},...classes.map(c=>({v:c,l:`📚 الفصل ${c}`}))];
  return buildAttPage({
    title:"📝 تسجيل الحضور اليومي",
    stuList, inp:G.adAttInp,
    clsVal:G.adCls, clsOpts,
    onClsChange:"adChangeCls", onSave:"saveAdA", onBulk:"adBulkSet", onClear:"adBulkClear",
    onRowChange:"", prefix:"ad",
    saved:G.adAttOk, savedStats:st
  });
}
function pgTeaHist(){
  const myClasses=G.user.classes||[];
  const myStus=STUS.filter(s=>myClasses.includes(s.cls));
  // Build history: group records by date across teacher's students
  const byDate={};
  myStus.forEach(s=>{
    (RECS[s.id]||[]).forEach(r=>{
      if(!byDate[r.d]) byDate[r.d]={date:r.d,cls:{},pr:0,ab:0,la:0,ex:0,tot:0};
      if(!byDate[r.d].cls[s.cls]) byDate[r.d].cls[s.cls]=true;
      byDate[r.d].tot++;
      if(r.s==="حاضر") byDate[r.d].pr++;
      else if(r.s==="غائب بدون عذر") byDate[r.d].ab++;
      else if(r.s==="غائب بعذر") byDate[r.d].ex++;
      else if(r.s==="متأخر") byDate[r.d].la++;
    });
  });
  const rows=Object.values(byDate).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30);
  return `<div class="card"><div class="ch"><div class="ct">📋 سجل الحضور المُسجَّل</div>
    <span style="font-size:.72rem;color:var(--text3)">آخر 30 يوم لفصولك</span></div>
  ${rows.length===0?`<div class="empty">📭 لم تُسجِّل أي حضور بعد</div>`:`
  <div class="th">← اسحب →</div>
  <div class="tw"><table><thead><tr>
    <th>التاريخ</th><th>الفصول</th><th>حاضر</th><th>غائب</th><th>بعذر</th><th>متأخر</th><th>نسبة الحضور</th>
  </tr></thead><tbody>
  ${rows.map(r=>{
    const pct=r.tot>0?Math.round(r.pr/r.tot*100):0;
    const clsStr=Object.keys(r.cls).join("، ");
    return `<tr>
      <td style="direction:ltr;text-align:right;font-weight:600">${r.date}</td>
      <td><strong>${x(clsStr)}</strong></td>
      <td style="color:var(--ok);font-weight:700">${r.pr}</td>
      <td style="color:var(--err);font-weight:700">${r.ab}</td>
      <td style="color:var(--warn);font-weight:700">${r.ex}</td>
      <td style="color:#1565c0;font-weight:700">${r.la}</td>
      <td><div class="flex" style="gap:6px">${pb(pct)}<strong style="color:${pct>=90?"var(--ok)":pct>=75?"var(--warn)":"var(--err)"};font-size:.76rem">${pct}%</strong></div></td>
    </tr>`;
  }).join("")}
  </tbody></table></div>`}
  </div>`;
}
function pgTeaBadge(){
  const myClasses=G.user.classes||["5A","6B"];
  const ms=STUS.filter(s=>myClasses.includes(s.cls));
  return `<div class="card"><div class="ch"><div class="ct">🏅 إصدار الشارات</div></div>
    <div class="sgrid3">${ms.map(s=>`<div style="background:var(--bg);border-radius:13px;padding:14px">
      <div class="flex" style="margin-bottom:10px"><div class="av av36 av-b">${ini(s.name)}</div><div><div class="cp">${x(s.name)}</div><div class="cs">حضور ${s.att}%</div></div></div>
      <div style="margin-bottom:9px">${s.badges.length?s.badges.map(b=>`<span class="bchip">🏅 ${x(b)}</span>`).join(""):`<span class="cs">لا توجد شارات</span>`}</div>
      <div class="bgrp">${["طالب ملتزم","حضور كامل","تميز سلوكي","متفوق أكاديمياً","قدوة حسنة","تحسن ملحوظ"].filter(b=>!s.badges.includes(b)).map(b=>`<button class="btn b-g b-xs" onclick="addB('${x(s.id)}','${x(b)}')">+ ${x(b)}</button>`).join("")}</div>
    </div>
</div>`).join("")}
  </div>`;
}

/* ══ 9. MODALS & VALIDATION ══════════════════════════════ */

function showM(id){document.getElementById(id)?.classList.remove("H")}
function hideM(id){document.getElementById(id)?.classList.add("H")}

function vld(fields){
  let ok=true;
  fields.forEach(f=>{
    const el=document.getElementById(f.id);const ee=document.getElementById(f.id+"e");
    if(!el)return;const v=(el.value||"").trim();let m="";
    if(f.req&&!v)m="مطلوب";
    else if(f.id10&&!/^\d{10,}$/.test(v))m="10 أرقام على الأقل";
    else if(f.email&&v&&!/\S+@\S+\.\S+/.test(v))m="معرف غير صحيح، أرقام فقط";
    else if(f.uniq&&f.arr.find(z=>z.id===v))m="هذا الرقم موجود مسبقاً";
    if(ee)ee.textContent=m;if(m)ok=false;
  });return ok;
}
function gv(id){return(document.getElementById(id)?.value||"").trim()}
function openAddSchModal(){G.editSchId=null;setpg("schools");setTimeout(()=>showM("addSchM"),30);}
function openEditSchModal(id){G.editSchId=id;setpg("schools");setTimeout(()=>showM("editSchM"),30);}
function updateSchLogo(id,logo){
  const s=SCHOOLS.find(z=>z.id===id);
  if(s){s.logo=logo;s.logoImg=null;G.editSchId=id;dbSave();setpg("schools");setTimeout(()=>showM("editSchM"),30);}
}
function previewSchLogo(input,schId){
  const file=input.files[0];
  if(!file) return;
  if(file.size>512000){showToast('⚠️ حجم الصورة يتجاوز 500KB','t-warn');return;}
  const reader=new FileReader();
  reader.onload=e=>{
    const s=SCHOOLS.find(z=>z.id===schId);
    if(!s) return;
    s.logoImg=e.target.result;
    // Update preview immediately without re-render
    const prev=document.getElementById('schLogoPreview');
    if(prev) prev.innerHTML=`<img src="${e.target.result}" style="width:100%;height:100%;object-fit:cover">`;
    dbSave();showToast('✅ تم رفع الشعار','t-ok');
  };
  reader.readAsDataURL(file);
}
function removeSchLogo(schId){
  const s=SCHOOLS.find(z=>z.id===schId);
  if(s){s.logoImg=null;dbSave();G.editSchId=schId;setpg("schools");setTimeout(()=>showM("editSchM"),30);}
}
function deleteSch(id){
  const sch=SCHOOLS.find(s=>s.id===id);
  if(!sch)return;
  showConfirm('هل أنت متأكد من حذف المدرسة:\n' + sch.name, function(){
    const i=SCHOOLS.findIndex(s=>s.id===id);
    if(i<0)return;
    SCHOOLS.splice(i,1);
    G.editSchId=null;
    if(sch.email&&USERS[sch.email]&&USERS[sch.email].role==="schooladmin")delete USERS[sch.email];
    dbSave();setpg("schools");
    showToast('🗑️ تم حذف المدرسة: '+sch.name,'t-warn');
  });
}
function saveSch(){
  if(!vld([{id:"sN",req:true},{id:"sA",req:true},{id:"sAid",req:true,id10:true},{id:"sAd",req:true},{id:"sEm",req:true,email:true}]))return;
  const newId="SCH"+Date.now();
  const defaultPw="admin"+Math.random().toString(36).slice(-4);
  const em=gv("sEm");
  SCHOOLS.push({
    id:newId, name:gv("sN"), admin:gv("sA"), adminId:gv("sAid"),
    addr:gv("sAd"), email:em, logo:"🏫",
    stu:0, tea:0, att:0, phone:"",
    studyDays:["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس"],
    periodsPerDay:7, classes:[], adminPw:defaultPw, absThreshold:10
  });
  // Create USERS entry so school admin can log in
  USERS[em]={pw:defaultPw, role:"schooladmin", name:gv("sA"), sId:newId, sName:gv("sN")};
  dbSave();hideM("addSchM");setpg("schools");
  showToast('✅ تم إضافة المدرسة — كلمة المرور الافتراضية: '+defaultPw,'t-ok',7000);
}
function saveEditSch(id){
  const errs=[];
  const nm=(document.getElementById("eSchN")?.value||"").trim();
  const ad=(document.getElementById("eSchA")?.value||"").trim();
  const aid=(document.getElementById("eSchAid")?.value||"").trim();
  const addr=(document.getElementById("eSchAd")?.value||"").trim();
  const pw=(document.getElementById("eSchPw")?.value||"").trim();
  const em=(document.getElementById("eSchEm")?.value||"").trim();
  if(!nm){document.getElementById("eSchNe").textContent="مطلوب";errs.push(1);}else{document.getElementById("eSchNe").textContent="";}
  if(!ad){document.getElementById("eSchAe").textContent="مطلوب";errs.push(1);}else{document.getElementById("eSchAe").textContent="";}
  if(!aid||!/^\d{10,}$/.test(aid)){document.getElementById("eSchAide").textContent="10 أرقام على الأقل";errs.push(1);}else{document.getElementById("eSchAide").textContent="";}
  if(!addr){document.getElementById("eSchAde").textContent="مطلوب";errs.push(1);}else{document.getElementById("eSchAde").textContent="";}
  if(!em||!/^\d+$/.test(em)){document.getElementById("eSchEme").textContent="معرف غير صحيح، أرقام فقط";errs.push(1);}else{document.getElementById("eSchEme").textContent="";}
  if(pw&&pw.length<6){document.getElementById("eSchPwe").textContent="6 أحرف على الأقل";errs.push(1);}else{document.getElementById("eSchPwe").textContent="";}
  if(errs.length)return;
  const s=SCHOOLS.find(z=>z.id===id);
  if(!s) return;
  const oldEmail=s.email;
  s.name=nm;s.admin=ad;s.adminId=aid;s.addr=addr;s.email=em;
  // Update USERS entry: handle email change
  if(oldEmail && oldEmail!==em && USERS[oldEmail]){
    USERS[em]={...USERS[oldEmail],name:ad,sName:nm};
    delete USERS[oldEmail];
  } else if(USERS[em]) {
    USERS[em].name=ad;USERS[em].sName=nm;
  }
  if(pw){
    s.adminPw=pw;
    if(USERS[em]) USERS[em].pw=pw;
    else if(USERS[oldEmail]) USERS[oldEmail].pw=pw;
  }
  // Update current user session if editing own school
  if(G.user&&G.user.sId===id){G.user.sName=nm;if(oldEmail===G.user.email)G.user.email=em;}
  dbSave();G.editSchId=null;hideM("editSchM");setpg("schools");
  showToast('✅ تم تحديث بيانات المدرسة','t-ok');
}
function openEditStuModal(id){G.editStuId=id;setpg("students");setTimeout(()=>showM("editStuM"),30);}
function deleteStu(id){
  const stu=STUS.find(s=>s.id===id);
  if(!stu)return;
  showConfirm('هل أنت متأكد من حذف الطالب:\n' + stu.name, function(){
    const i=STUS.findIndex(s=>s.id===id);
    if(i<0)return;
    STUS.splice(i,1);
    delete RECS[id];
    const pi=PARENT_ACCOUNTS.findIndex(p=>p.stuIds.length===1&&p.stuIds[0]===id);
    if(pi>=0)PARENT_ACCOUNTS.splice(pi,1);
    else PARENT_ACCOUNTS.forEach(p=>{p.stuIds=p.stuIds.filter(s=>s!==id);});
    G.editStuId=null;
    dbSave();setpg("students");
    showToast('🗑️ تم حذف الطالب: '+stu.name,'t-warn');
  });
}
function saveEditStu(id){
  const nm=(document.getElementById("eStuN")?.value||"").trim();
  const addr=(document.getElementById("eStuAd")?.value||"").trim();
  const em=(document.getElementById("eStuEm")?.value||"").trim();
  const grade=(document.getElementById("eStuGrade")?.value||"").trim();
  const pn=(document.getElementById("eStuPN")?.value||"").trim();
  const pin=(document.getElementById("eStuPin")?.value||"").trim();
  const ph=(document.getElementById("eStuPH")?.value||"").trim();
  const cls=document.getElementById("eStuCl")?.value||"";
  let ok=true;
  if(!nm){if(document.getElementById("eStuNe"))document.getElementById("eStuNe").textContent="مطلوب";ok=false;}else{if(document.getElementById("eStuNe"))document.getElementById("eStuNe").textContent="";}
  if(!addr){if(document.getElementById("eStuAde"))document.getElementById("eStuAde").textContent="مطلوب";ok=false;}else{if(document.getElementById("eStuAde"))document.getElementById("eStuAde").textContent="";}
  if(!em||!/^\d+$/.test(em)){if(document.getElementById("eStuEme"))document.getElementById("eStuEme").textContent="معرف غير صحيح، أرقام فقط";ok=false;}else{if(document.getElementById("eStuEme"))document.getElementById("eStuEme").textContent="";}
  if(!ok)return;
  const s=STUS.find(z=>z.id===id);
  if(!s) return;
  s.name=nm;s.addr=addr;s.email=em;s.cls=cls;
  if(grade) s.grade=grade;
  if(pn) s.parentName=pn;
  if(ph) s.parentPhone=ph;
  // Sync PARENT_ACCOUNTS name
  const _pa=PARENT_ACCOUNTS.find(p=>p.stuIds.includes(id));
  if(_pa&&pn) _pa.name=pn;

  if(_pa && pin) _pa.pin = pin;

  G.editStuId=null;hideM("editStuM");
  dbSave();setpg("students");
  showToast('✅ تم تحديث بيانات الطالب','t-ok');
}
function saveStu(){
  if(!vld([{id:"stN",req:true},{id:"stId",req:true,id10:true,uniq:true,arr:STUS},{id:"stAd",req:true},{id:"stEm",req:true,email:true}]))return;
  const newStu={
    id:gv("stId"),name:gv("stN"),
    cls:gv("stCl"),
    grade:gv("stGrade")||"الخامس",
    email:gv("stEm"),addr:gv("stAd"),
    att:100,abs:0,status:"حاضر",badges:[],
    parentName:gv("stPN")||"",
    parentPhone:gv("stPH")||""
  };
  STUS.push(newStu);
  // Auto-create parent account with default PIN (last 4 digits of ID)
  const defaultPin=newStu.id.slice(-4);
  if(!PARENT_ACCOUNTS.find(p=>p.stuIds.includes(newStu.id))){
    PARENT_ACCOUNTS.push({
      id:"p"+(Date.now()),
      name:newStu.parentName||"ولي أمر "+newStu.name,
      pin:defaultPin,
      stuIds:[newStu.id]
    });
  }
  hideM("addStuM");setpg("students");
  showToast('✅ تم إضافة الطالب — رقم سر ولي الأمر: '+defaultPin,'t-ok',5000);
}
function openEditTeaModal(id){G.editTeaId=id;setpg("teachers");setTimeout(()=>showM("editTeaM"),30);}
function deleteTea(id){
  const tea=TEAS.find(t=>t.id===id);
  if(!tea)return;
  showConfirm('هل أنت متأكد من حذف المعلم:\n' + tea.name, function(){
    const i=TEAS.findIndex(t=>t.id===id);
    if(i<0)return;
    TEAS.splice(i,1);
    if(tea.email&&USERS[tea.email]&&USERS[tea.email].role==="teacher")delete USERS[tea.email];
    SCHEDULE.forEach(e=>{if(e.teacherId===id)e.teacherId=null;});
    G.editTeaId=null;
    dbSave();setpg("teachers");
    showToast('🗑️ تم حذف المعلم: '+tea.name,'t-warn');
  });
}
function toggleTeaCls(teaId, cls){
  const t=TEAS.find(z=>z.id===teaId);if(!t)return;
  const i=(t.classes||[]).indexOf(cls);
  if(i>=0) t.classes.splice(i,1); else t.classes.push(cls);
  G.editTeaId=teaId;setpg("teachers");setTimeout(()=>showM("editTeaM"),30);
}
function saveEditTea(id){
  const nm=(document.getElementById("eTeaN")?.value||"").trim();
  const su=(document.getElementById("eTeaSu")?.value||"").trim();
  const addr=(document.getElementById("eTeaAd")?.value||"").trim();
  const pw=(document.getElementById("eTeaPw")?.value||"").trim();
  const em=(document.getElementById("eTeaEm")?.value||"").trim();
  let ok=true;
  const setE=(eid,msg)=>{const el=document.getElementById(eid);if(el)el.textContent=msg;};
  if(!nm){setE("eTeaNe","مطلوب");ok=false;}else{setE("eTeaNe","");}
  if(!su){setE("eTeaSue","مطلوب");ok=false;}else{setE("eTeaSue","");}
  if(!addr){setE("eTeaAde","مطلوب");ok=false;}else{setE("eTeaAde","");}
  if(!em||!/^\d+$/.test(em)){setE("eTeaEme","معرف غير صحيح، أرقام فقط");ok=false;}else{setE("eTeaEme","");}
  
  if(pw&&pw.length<6){setE("eTeaPwe","6 أحرف على الأقل");ok=false;}else{if(document.getElementById("eTeaPwe"))setE("eTeaPwe","");}
if(!ok)return;
  const t=TEAS.find(z=>z.id===id);
  if(!t) return;
  const oldTeaEmail=t.email;
  t.name=nm;t.sub=su;t.addr=addr;t.email=em;
  
  if(pw && oldTeaEmail && USERS[oldTeaEmail]) {
     USERS[oldTeaEmail].pw = pw;
  }
// Sync USERS entry
  if(oldTeaEmail && USERS[oldTeaEmail] && USERS[oldTeaEmail].role==="teacher"){
    if(oldTeaEmail!==em){
      USERS[em]={...USERS[oldTeaEmail],name:nm};
      delete USERS[oldTeaEmail];
    } else {
      USERS[em].name=nm;
    }
  }
  G.editTeaId=null;hideM("editTeaM");
  dbSave();setpg("teachers");
  showToast('✅ تم تحديث بيانات المعلم','t-ok');
}
function saveTea(){
  if(!vld([{id:"tN",req:true},{id:"tId",req:true,id10:true,uniq:true,arr:TEAS},{id:"tSu",req:true},{id:"tAd",req:true},{id:"tEm",req:true,id10:false}]))return;
  const em=gv("tEm");
  const defaultPw="tea"+Math.random().toString(36).slice(-5);
  TEAS.push({id:gv("tId"),name:gv("tN"),sub:gv("tSu"),email:em,addr:gv("tAd"),classes:[]});
  // Create USERS entry so teacher can log in
  if(!USERS[em]){
    const mySchool=SCHOOLS.find(s=>s.id===G.user?.sId)||SCHOOLS[0];
    USERS[em]={pw:defaultPw, role:"teacher", name:gv("tN"),
               sId:G.user?.sId||"", sName:mySchool?.name||"", classes:[]};
  }
  dbSave();hideM("addTeaM");setpg("teachers");
  showToast('✅ تم إضافة المعلم — كلمة المرور: '+defaultPw,'t-ok',7000);
}


/* ══ 10. BADGES ══════════════════════════════════════════ */

function addB(sid,badge){const s=STUS.find(z=>z.id===sid);if(s&&!s.badges.includes(badge)){s.badges.push(badge);dbSave();setpg("badges");}}

/* ══════════════════════════════════════════════════════════
   EXPORT — PDF (jsPDF + autoTable)
   ══════════════════════════════════════════════════════════ */
function exportStudentsPDF() {
  try {
    const expStus = G.repCls && G.repCls !== "all" ? STUS.filter(s => s.cls === G.repCls) : STUS;
    const sorted = expStus.slice().sort((a,b) => G.repSortDir === "desc" ? b.att - a.att : a.att - b.att);

    const container = document.createElement('div');
    container.className = 'pdf-container';
    container.innerHTML = `
      <div class="pdf-header">
        <h2>تقرير حضور الطلاب</h2>
        <p>تاريخ الإصدار: ${new Date().toLocaleDateString('ar-SA')}</p>
      </div>
      <table class="pdf-table">
        <thead>
          <tr><th>رقم الهوية</th><th>اسم الطالب</th><th>الفصل</th><th>نسبة الحضور</th><th>أيام الغياب</th><th>الحالة</th><th>الأوسمة</th></tr>
        </thead>
        <tbody>
          ${sorted.map(s => `<tr>
            <td>${s.id}</td>
            <td>${x(s.name)}</td>
            <td>${s.cls}</td>
            <td dir="ltr">${s.att}%</td>
            <td>${s.abs}</td>
            <td>${s.status || '-'}</td>
            <td>${s.badges.join('، ') || '—'}</td>
          </tr>`).join('')}
        </tbody>
      </table>
      <div class="pdf-footer">تم الإنشاء بواسطة نظام تتبع الحضور</div>
    `;

    const opt = {
      margin: [10, 10],
      filename: `students-report-${new Date().toISOString().slice(0,10)}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
    };

    showToast('⏳ جاري تصدير التقرير، يرجى الانتظار...', 't-info');
    html2pdf().set(opt).from(container).save().then(() => {
      showToast('✅ تم تصدير PDF بنجاح', 't-ok');
      addNotif('ok','📄','تم تصدير تقرير الطلاب PDF');
    });
  } catch(e) { showToast('❌ فشل التصدير: ' + e.message, 't-err'); }
}

function exportAttendancePDF() {
  try {
    let from=null, to=null;
    if(G.attLogFilt==="custom" && (G.attLogFrom || G.attLogTo)){
      if(G.attLogFrom) from=new Date(G.attLogFrom);
      if(G.attLogTo) { to=new Date(G.attLogTo); to.setHours(23,59,59,999); }
    } else if(G.attLogFilt!=="custom" && G.attLogFilt!=="all"){
      const daysMap={week:7,month:30,"3m":90,"6m":180,"12m":365};
      const d=daysMap[G.attLogFilt]||30;
      from=new Date(); from.setDate(from.getDate()-d);
    }

    let filtRows=[];
    STUS.forEach(s=>{
      if(G.attLogCls!=="all" && s.cls!==G.attLogCls) return;
      (RECS[s.id]||[]).forEach(r=>{
        if(G.attLogStatus!=="all" && r.s!==G.attLogStatus) return;
        const rd=new Date(r.d);
        if(from && rd<from) return;
        if(to && rd>to) return;
        filtRows.push({sid:s.id, sn:s.name, cl:s.cls, d:r.d, s:r.s, att:s.att});
      });
    });

    filtRows.sort((a,b)=>new Date(b.d)-new Date(a.d));

    const container = document.createElement('div');
    container.className = 'pdf-container';
    container.innerHTML = `
      <div class="pdf-header">
        <h2>سجل الغياب والحضور</h2>
        <p>تاريخ الإصدار: ${new Date().toLocaleDateString('ar-SA')} | عدد السجلات: ${filtRows.length}</p>
      </div>
      <table class="pdf-table">
        <thead>
          <tr><th>رقم الهوية</th><th>اسم الطالب</th><th>الفصل</th><th>التاريخ</th><th>الحالة</th><th>النسبة</th></tr>
        </thead>
        <tbody>
          ${filtRows.map(r => `<tr>
            <td>${r.sid}</td>
            <td>${x(r.sn)}</td>
            <td>${r.cl}</td>
            <td dir="ltr">${r.d}</td>
            <td style="color:${r.s==='حاضر'?'#2e7d32':r.s.includes('بدون')?'#c62828':r.s==='متأخر'?'#1565c0':'#f57c00'};font-weight:bold">${r.s}</td>
            <td dir="ltr">${r.att}%</td>
          </tr>`).join('')}
        </tbody>
      </table>
      <div class="pdf-footer">نظام تتبع الحضور</div>
    `;

    const opt = {
      margin: [10, 10],
      filename: `attendance-log-${new Date().toISOString().slice(0,10)}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    showToast('⏳ جاري تصدير التقرير...', 't-info');
    html2pdf().set(opt).from(container).save().then(() => {
      showToast('✅ تم تصدير سجل الغياب PDF', 't-ok');
    });
  } catch(e) { showToast('❌ فشل التصدير: ' + e.message, 't-err'); }
}

/* ══════════════════════════════════════════════════════════
   EXPORT — XLSX (SheetJS)
   ══════════════════════════════════════════════════════════ */
function exportStudentsXLSX(){
  try{
    const wb=XLSX.utils.book_new();

    // Students sheet
    const stuData=[
      ['رقم الهوية','الاسم','الفصل','المرحلة','البريد','العنوان','نسبة الحضور','أيام الغياب','آخر حالة','اسم ولي الأمر','هاتف ولي الأمر'],
      ...STUS.map(s=>[s.id,s.name,s.cls,s.grade||'',s.email,s.addr,s.att+'%',s.abs,s.status,s.parentName||'',s.parentPhone||''])
    ];
    const ws1=XLSX.utils.aoa_to_sheet(stuData);
    ws1['!cols']=[{wch:14},{wch:26},{wch:8},{wch:12},{wch:22},{wch:16},{wch:10},{wch:10},{wch:18},{wch:20},{wch:14}];
    XLSX.utils.book_append_sheet(wb,ws1,'الطلاب');

    // Attendance log sheet
    const recData=[
      ['رقم الهوية','اسم الطالب','الفصل','التاريخ','الحالة'],
      ...STUS.flatMap(s=>(RECS[s.id]||[]).map(r=>[s.id,s.name,s.cls,r.d,r.s]))
    ];
    const ws2=XLSX.utils.aoa_to_sheet(recData);
    ws2['!cols']=[{wch:14},{wch:26},{wch:8},{wch:14},{wch:20}];
    XLSX.utils.book_append_sheet(wb,ws2,'سجل الحضور');

    // Summary sheet
    const sumData=[
      ['ملخص إحصائي',''],
      ['إجمالي الطلاب',STUS.length],
      ['حاضرون اليوم',STUS.filter(s=>s.status==='حاضر').length],
      ['غائبون اليوم',STUS.filter(s=>s.status!=='حاضر').length],
      ['طلاب بغياب مفرط (10+)',STUS.filter(s=>s.abs>=10).length],
      ['متوسط نسبة الحضور',(STUS.reduce((a,s)=>a+s.att,0)/STUS.length).toFixed(1)+'%'],
      ['تاريخ التصدير',new Date().toLocaleDateString('ar-SA')],
    ];
    const ws3=XLSX.utils.aoa_to_sheet(sumData);
    ws3['!cols']=[{wch:28},{wch:16}];
    XLSX.utils.book_append_sheet(wb,ws3,'ملخص');

    XLSX.writeFile(wb,`students-report-${new Date().toISOString().slice(0,10)}.xlsx`);
    showToast('✅ تم تصدير XLSX بنجاح','t-ok');
    addNotif('ok','📊','تم تصدير ملف Excel للطلاب');
  }catch(e){showToast('❌ فشل: '+e.message,'t-err');}
}

function exportAttendanceXLSX(){
  try{
    const wb=XLSX.utils.book_new();
    // Apply same filters as the attendance log page
    const myClasses=G.user.classes||[];
    const baseStus=G.user.role==='teacher'?STUS.filter(s=>myClasses.includes(s.cls)):STUS;
    let filtRows=baseStus.flatMap(s=>(RECS[s.id]||[]).map(r=>({...r,sn:s.name,sid:s.id,cl:s.cls,att:s.att,abs:s.abs})));
    if(G.attLogCls!=="all") filtRows=filtRows.filter(r=>r.cl===G.attLogCls);
    if(G.attLogQ){const q=G.attLogQ.toLowerCase();filtRows=filtRows.filter(r=>r.sn.includes(q)||r.sid.includes(q));}
    if(G.attLogPeriod!=="all"&&G.attLogPeriod!=="custom"){
      const d=new Date();d.setHours(0,0,0,0);
      const _pm={'week':0,'month':1,'3m':3,'9m':9,'12m':12}[G.attLogPeriod]||0;
      if(G.attLogPeriod==='week'){d.setDate(d.getDate()-7);filtRows=filtRows.filter(r=>new Date(r.d)>=d);}
      else if(_pm){d.setMonth(d.getMonth()-_pm);filtRows=filtRows.filter(r=>new Date(r.d)>=d);}
    }
    const rows=[
      ['رقم الهوية','الاسم','الفصل','التاريخ','الحالة','نسبة الحضور','أيام الغياب'],
      ...filtRows.map(r=>[r.sid,r.sn,r.cl,r.d,r.s,r.att+'%',r.abs])
    ];
    const ws=XLSX.utils.aoa_to_sheet(rows);
    ws['!cols']=[{wch:14},{wch:26},{wch:8},{wch:14},{wch:20},{wch:12},{wch:12}];
    XLSX.utils.book_append_sheet(wb,ws,'سجل الغياب');
    XLSX.writeFile(wb,`attendance-log-${new Date().toISOString().slice(0,10)}.xlsx`);
    showToast('✅ تم تصدير سجل الغياب XLSX ('+filtRows.length+' سجل)','t-ok');
  }catch(e){showToast('❌ فشل: '+e.message,'t-err');}
}

/* ══════════════════════════════════════════════════════════
   IMPORT — CSV/XLSX (SheetJS)
   ══════════════════════════════════════════════════════════ */
let IMPORT_PREVIEW_DATA=[];

function openImportModal(){
  IMPORT_PREVIEW_DATA=[];
  showM('importStuM');
}

function handleImportFile(input){
  const file=input.files[0];if(!file)return;
  const ext=file.name.split('.').pop().toLowerCase();
  const reader=new FileReader();
  reader.onload=e=>{
    try{
      let rows=[];
      if(ext==='csv'){
        const text=e.target.result;
        const lines=text.split('\n').filter(l=>l.trim());
        rows=lines.map(l=>l.split(',').map(c=>c.trim().replace(/^"|"$/g,'')));
      } else {
        const wb=XLSX.read(e.target.result,{type:'array'});
        const ws=wb.Sheets[wb.SheetNames[0]];
        rows=XLSX.utils.sheet_to_json(ws,{header:1}).filter(r=>r.some(c=>c));
      }
      if(rows.length<2){showToast('⚠️ الملف فارغ أو غير صحيح','t-warn');return;}
      IMPORT_PREVIEW_DATA=rows;
      renderImportPreview(rows);
    }catch(err){showToast('❌ خطأ في قراءة الملف','t-err');}
  };
  if(ext==='csv') reader.readAsText(file,'UTF-8');
  else reader.readAsArrayBuffer(file);
}

function renderImportPreview(rows){
  const header=rows[0];const data=rows.slice(1,6);
  const preview=document.getElementById('importPreview');
  if(!preview)return;
  preview.innerHTML=`
    <div style="padding:10px 14px;background:var(--bg2);font-size:.78rem;font-weight:700;color:var(--text2)">
      معاينة أول ${Math.min(data.length,5)} صفوف من ${rows.length-1} إجمالاً
    </div>
    <div class="tw" style="max-height:180px;overflow:auto">
      <table>
        <thead><tr>${header.map(h=>`<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${data.map(r=>`<tr>${r.map(c=>`<td>${c||''}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    <div style="padding:10px 14px;font-size:.76rem;color:var(--text3)">
      📋 النظام يتوقع الأعمدة: <strong>رقم الهوية، الاسم، الفصل، العنوان، البريد</strong> (بالترتيب أو بالأسماء)
    </div>`;
  document.getElementById('importConfirmBtn').style.display='flex';
}

function confirmImport(){
  if(!IMPORT_PREVIEW_DATA.length){showToast('لا توجد بيانات للاستيراد','t-warn');return;}
  const headerRaw=IMPORT_PREVIEW_DATA[0].map(h=>(h||'').toString().trim());
  const header=headerRaw.map(h=>h.toLowerCase().replace(/\s*\*$/,'').trim());
  const rows=IMPORT_PREVIEW_DATA.slice(1);

  // Column detection — matches both Arabic template and English variants
  const findCol=(variants)=>{
    for(const v of variants){
      const i=header.findIndex(h=>h.includes(v));
      if(i>=0) return i;
    }
    return -1;
  };

  // Map all fields from the template exactly
  const idCol       =findCol(['رقم الهوية','id','هوية','رقم']);
  const nameCol     =findCol(['الاسم الكامل','name','اسم']);
  const clsCol      =findCol(['الفصل','class','cls','فصل']);
  const gradeCol    =findCol(['المرحلة','grade','مرحلة']);
  const addrCol     =findCol(['العنوان','addr','address','عنوان']);
  const emCol       =findCol(['رقم الهوية / المعرّف','email','بريد','mail']);
  const parentNCol  =findCol(['اسم ولي الأمر','parent','ولي الأمر','parentname']);
  const parentPCol  =findCol(['هاتف ولي الأمر','phone','هاتف','parentphone']);

  if(idCol<0||nameCol<0){
    showToast('⚠️ تعذر تحديد أعمدة الهوية أو الاسم. تأكد من استخدام القالب الصحيح','t-warn');
    return;
  }

  let added=0,updated=0,skipped=0;
  const errors=[];

  rows.forEach((r,idx)=>{
    if(!r||!r.length||r.every(c=>!c)) return; // skip empty rows
    const id  =(r[idCol]  ||'').toString().trim().replace(/\.0$/,''); // remove Excel float suffix
    const name=(r[nameCol]||'').toString().trim();
    if(!id||!name){skipped++;return;}
    if(id.startsWith('#')){skipped++;return;} // comment rows

    // Validate ID
    if(!/^\d{7,}$/.test(id)){errors.push(`صف ${idx+2}: رقم هوية غير صحيح "${id}"`);skipped++;return;}

    const cls        =clsCol>=0     ?(r[clsCol]      ||'').toString().trim():'';
    const grade      =gradeCol>=0   ?(r[gradeCol]    ||'').toString().trim():'';
    const addr       =addrCol>=0    ?(r[addrCol]     ||'').toString().trim():'';
    const em         =emCol>=0      ?(r[emCol]       ||'').toString().trim():'';
    const parentName =parentNCol>=0 ?(r[parentNCol]  ||'').toString().trim():'';
    const parentPhone=parentPCol>=0 ?(r[parentPCol]  ||'').toString().trim():'';

    const existing=STUS.find(s=>s.id===id);
    if(existing){
      // Update existing — only overwrite non-empty values
      if(name)        existing.name=name;
      if(cls)         existing.cls=cls;
      if(grade)       existing.grade=grade;
      if(addr)        existing.addr=addr;
      if(em)          existing.email=em;
      if(parentName)  existing.parentName=parentName;
      if(parentPhone) existing.parentPhone=parentPhone;
      updated++;
    } else {
      STUS.push({
        id, name, cls, grade,
        email:em, addr,
        att:100, abs:0, status:'حاضر',
        badges:[],
        parentName, parentPhone
      });
      if(!RECS[id]) RECS[id]=[];
      added++;
    }
  });

  dbSave();
  hideM('importStuM');
  IMPORT_PREVIEW_DATA=[];

  const summary=`✅ تم: ${added} إضافة، ${updated} تحديث${skipped>0?'، '+skipped+' متجاهل':''}`;
  addNotif('ok','📥',`تم الاستيراد: ${added} جديد، ${updated} تحديث`,'students');
  showToast(summary,'t-ok',5000);

  if(errors.length){
    setTimeout(()=>showToast('⚠️ '+errors.slice(0,2).join(' | '),'t-warn',6000),1000);
  }
  setpg('students');
}

function downloadImportTemplate(){
  try{
    const wb=XLSX.utils.book_new();

    // Sheet 1: Template — exactly matching manual add student form fields
    const classes=[...new Set(STUS.map(s=>s.cls))].sort();
    const headers=[
      'رقم الهوية *',
      'الاسم الكامل *',
      'الفصل',
      'المرحلة الدراسية',
      'العنوان *',
      'رقم الهوية / المعرّف *',
      'اسم ولي الأمر',
      'هاتف ولي الأمر',
    ];
    const example1=[
      '1000000010',
      'عبدالله أحمد المطيري',
      classes[0]||'5A',
      'الخامس',
      'الرياض',
      'student1@example.com',
      'أحمد المطيري',
      '0501234567',
    ];
    const example2=[
      '1000000011',
      'نورة خالد السالم',
      classes[1]||'6B',
      'السادس',
      'جدة',
      'student2@example.com',
      'خالد السالم',
      '0507654321',
    ];

    const data=[headers, example1, example2];
    const ws=XLSX.utils.aoa_to_sheet(data);

    // Column widths matching field importance
    ws['!cols']=[
      {wch:16}, // ID
      {wch:28}, // Name
      {wch:10}, // Class
      {wch:16}, // Grade
      {wch:18}, // Address
      {wch:26}, // Email
      {wch:22}, // Parent name
      {wch:16}, // Parent phone
    ];

    // Style header row bold (SheetJS CE doesn't support styles, but mark with *)
    XLSX.utils.book_append_sheet(wb, ws, 'بيانات الطلاب');

    // Sheet 2: Instructions
    const instrData=[
      ['تعليمات الاستيراد', ''],
      ['', ''],
      ['الحقل', 'التفاصيل'],
      ['رقم الهوية *', 'مطلوب — 10 أرقام على الأقل، فريد لكل طالب'],
      ['الاسم الكامل *', 'مطلوب — الاسم الرباعي للطالب'],
      ['الفصل', 'اختياري — مثل: 5A أو 6B'],
      ['المرحلة الدراسية', 'اختياري — مثل: الخامس، السادس'],
      ['العنوان *', 'مطلوب — المدينة أو الحي'],
      ['رقم الهوية / المعرّف *', 'مطلوب — بريد صحيح'],
      ['اسم ولي الأمر', 'اختياري'],
      ['هاتف ولي الأمر', 'اختياري'],
      ['', ''],
      ['ملاحظات', ''],
      ['• الصفوف التي تبدأ بعلامة # تُتجاهل', ''],
      ['• إذا كان رقم الهوية موجوداً مسبقاً، سيتم تحديث بيانات الطالب', ''],
      ['• يمكن حذف عمود المرحلة واتركه فارغاً', ''],
      ['• الأعمدة الاختيارية يمكن تركها فارغة', ''],
      ['', ''],
      ['الفصول المتاحة في النظام:', classes.join(' | ')||'لا توجد فصول محددة'],
    ];
    const wsInstr=XLSX.utils.aoa_to_sheet(instrData);
    wsInstr['!cols']=[{wch:32},{wch:50}];
    XLSX.utils.book_append_sheet(wb, wsInstr, 'التعليمات');

    XLSX.writeFile(wb, 'قالب_استيراد_الطلاب.xlsx');
    showToast('✅ تم تنزيل القالب','t-ok');
    addNotif('ok','📋','تم تنزيل قالب استيراد الطلاب');
  }catch(e){showToast('❌ فشل: '+e.message,'t-err');}
}

/* ══════════════════════════════════════════════════════════
   MESSAGING SYSTEM — with strict data isolation per role
   ══════════════════════════════════════════════════════════ */

/* helpers */
function fmtTime(iso){
  const d=new Date(iso);
  const now=new Date();
  const diff=now-d;
  if(diff<60000)return "الآن";
  if(diff<3600000)return Math.floor(diff/60000)+"د";
  if(diff<86400000)return d.toLocaleTimeString("ar",{hour:"2-digit",minute:"2-digit"});
  return d.toLocaleDateString("ar-SA",{month:"short",day:"numeric"});
}
function fmtTimeFull(iso){
  return new Date(iso).toLocaleString("ar-SA",{year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
}

/* SECURITY: return only messages this user can see */
function myMsgs(email){
  return MSGS.filter(m=>
    m.fromId===email ||           // sent by me
    m.toAll===true ||             // broadcast (everyone sees it)
    (m.toIds||[]).includes(email) // addressed to me
  );
}
/* parent messages: only for a specific student ID */
function parentMsgs(stuId){
  const pEmail=parentEmail(stuId);
  return MSGS.filter(m=>
    (m.toIds||[]).includes(pEmail) ||
    m.fromId===pEmail
  ).sort((a,b)=>new Date(b.time)-new Date(a.time));
}
/* unread count for a parent (by studentId) */
function parentUnread(stuId){
  const pEmail=parentEmail(stuId);
  return parentMsgs(stuId).filter(m=>!(m.readBy||[]).includes(pEmail)).length;
}

/* count unread for badge */
function msgUnread(email){
  const cnt = myMsgs(email).filter(m=>!(m.readBy||[]).includes(email)).length;
  return cnt||0;
}

/* mark a message as read */
function markRead(msgId, email){
  const m=MSGS.find(z=>z.id===msgId);
  if(m&&!(m.readBy||[]).includes(email)) m.readBy.push(email);
}

/* get display name + role for an email (handles parent virtual emails) */
function userInfo(email){
  // virtual parent email?
  if(email&&email.startsWith("parent_")){
    const s=stuFromParentEmail(email);
    if(s) return {name:"👨‍👩‍👧 "+s.parentName, role:"ولي أمر "+s.name, av:"av-o"};
    return {name:"ولي أمر",role:"",av:"av-o"};
  }
  const u=USERS[email];
  if(!u) return {name:email,role:"",av:"av-b"};
  const roleAr={superadmin:"مسؤول عام",schooladmin:"مدير مدرسة",teacher:"معلم"}[u.role]||"";
  const av={superadmin:"av-p",schooladmin:"av-b",teacher:"av-g"}[u.role]||"av-b";
  return {name:u.name,role:roleAr,av};
}

/* build conversation list for current user */
function buildConvList(myEmail){
  const seen = myMsgs(myEmail);
  // group by "conversation partner" — for broadcasts, key = "broadcast"
  const convMap = {};
  seen.forEach(m=>{
    let key;
    if(m.toAll){
      key = "broadcast";
    } else {
      // conversation key = sorted pair of emails
      const other = m.fromId===myEmail
        ? (m.toIds[0]||"unknown")
        : m.fromId;
      key = [myEmail, other].map(e=>e.replace(/\|/g,"__p__")).sort().join("|");
    }
    if(!convMap[key]){convMap[key]={key,msgs:[],other:m.toAll?"broadcast":(m.fromId===myEmail?m.toIds[0]:m.fromId)};}
    convMap[key].msgs.push(m);
  });
  // sort each conversation by most recent
  return Object.values(convMap).map(c=>{
    c.msgs.sort((a,b)=>new Date(b.time)-new Date(a.time));
    c.latest=c.msgs[0];
    c.unread=c.msgs.filter(m=>!(m.readBy||[]).includes(myEmail)).length;
    return c;
  }).sort((a,b)=>new Date(b.latest.time)-new Date(a.latest.time));
}

/* get allowed recipients based on role (STRICT isolation) */
function allowedRecipients(myEmail){
  const me=USERS[myEmail];if(!me)return[];
  const list=[];
  if(me.role==="superadmin"){
    // SuperAdmin → school admins + all parents
    Object.entries(USERS).forEach(([em,u])=>{
      if(em!==myEmail&&u.role==="schooladmin") list.push({email:em,...userInfo(em),group:"staff"});
    });
    STUS.forEach(s=>{
      const pe=parentEmail(s.id);
      list.push({email:pe,...userInfo(pe),group:"parent",stuId:s.id});
    });
  } else if(me.role==="schooladmin"){
    // School Admin → superadmin + teachers + parents in THIS school only
    const mySchool=SCHOOLS.find(s=>s.id===me.sId);
    const myCls=mySchool?.classes||[];
    Object.entries(USERS).forEach(([em,u])=>{
      if(em!==myEmail&&(u.role==="superadmin"||u.role==="teacher"))
        list.push({email:em,...userInfo(em),group:"staff"});
    });
    STUS.filter(s=>myCls.length===0||myCls.includes(s.cls)).forEach(s=>{
      const pe=parentEmail(s.id);
      list.push({email:pe,...userInfo(pe),group:"parent",stuId:s.id});
    });
  } else if(me.role==="teacher"){
    // Teacher → school admin + parents of students in their classes
    Object.entries(USERS).forEach(([em,u])=>{
      if(em!==myEmail&&u.role==="schooladmin")
        list.push({email:em,...userInfo(em),group:"staff"});
    });
    const myCls=me.classes||[];
    STUS.filter(s=>myCls.includes(s.cls)).forEach(s=>{
      const pe=parentEmail(s.id);
      list.push({email:pe,...userInfo(pe),group:"parent",stuId:s.id});
    });
  }
  return list;
}
/* grouped recipients for the composer UI */
function recipientGroups(myEmail){
  const all=allowedRecipients(myEmail);
  return {
    staff: all.filter(r=>r.group==="staff"),
    parents: all.filter(r=>r.group==="parent"),
  };
}

/* can current user send broadcast? */
function canBroadcast(myEmail){
  const me=USERS[myEmail];
  return me&&(me.role==="superadmin"||me.role==="schooladmin");
}


// ===== MESSAGING FILTER FUNCTIONS v46 =====
function onRecipientTypeChange(type){
  G.compRecipientType=type;G.compRecipientClass="";
  G.compSelectedStudents=[];G.compRecipients=[];G.compToAll=false;
  const myEmail=G.user.email;
  const groups=recipientGroups(myEmail);
  if(type==="broadcast"){G.compToAll=true;}
  else if(type==="superadmin"){
    G.compRecipients=groups.staff.filter(r=>{const u=USERS[r.email];return u&&u.role==="superadmin";}).map(r=>r.email);
  }else if(type==="schooladmin"){
    G.compRecipients=groups.staff.filter(r=>{const u=USERS[r.email];return u&&u.role==="schooladmin";}).map(r=>r.email);
  }
  // teacher & student: wait for sub-selection
  refreshComposerRecipients();
}
function onRecipientClassChange(cls){
  G.compRecipientClass=cls;G.compSelectedStudents=[];G.compRecipients=[];
  refreshComposerRecipients();
}
function toggleStudentRecipient(stuId){
  if(G.compToAll)return;
  const pEmail=parentEmail(stuId);
  const idx=G.compSelectedStudents.indexOf(stuId);
  if(idx>=0){G.compSelectedStudents.splice(idx,1);G.compRecipients=G.compRecipients.filter(e=>e!==pEmail);}
  else{G.compSelectedStudents.push(stuId);G.compRecipients.push(pEmail);}
  refreshComposerRecipients();
}
function toggleTeacherRecipient(email){
  if(G.compToAll)return;
  const idx=G.compRecipients.indexOf(email);
  if(idx>=0)G.compRecipients.splice(idx,1);else G.compRecipients.push(email);
  refreshComposerRecipients();
}
function selectAllClassStudents(cls){
  STUS.filter(s=>s.cls===cls).forEach(s=>{
    if(!G.compSelectedStudents.includes(s.id)){
      G.compSelectedStudents.push(s.id);G.compRecipients.push(parentEmail(s.id));
    }
  });
  refreshComposerRecipients();
}
function clearClassStudents(cls){
  const ids=new Set(STUS.filter(s=>s.cls===cls).map(s=>s.id));
  const ems=new Set(STUS.filter(s=>s.cls===cls).map(s=>parentEmail(s.id)));
  G.compSelectedStudents=G.compSelectedStudents.filter(id=>!ids.has(id));
  G.compRecipients=G.compRecipients.filter(e=>!ems.has(e));
  refreshComposerRecipients();
}
function refreshComposerRecipients(){
  const modal=document.getElementById("newMsgModal");
  if(!modal||modal.classList.contains("H")){setpg("messages");setTimeout(()=>showM("newMsgModal"),30);return;}
  const myEmail=G.user.email;
  const groups=recipientGroups(myEmail);
  const secondaryEl=modal.querySelector("#composerSecondary");
  if(!secondaryEl)return;
  let h="";
  if(G.compRecipientType==="student"){
    const mySchool=SCHOOLS.find(s=>s.id===G.user.sId)||SCHOOLS[0];
    let classes=mySchool?.classes?.length?mySchool.classes:[...new Set(STUS.map(s=>s.cls))].sort();
    if(G.user.role==="teacher")classes=G.user.classes||[];
    if(!G.compRecipientClass){
      h=`<div style="margin-bottom:8px"><div style="font-size:.72rem;color:var(--text3);font-weight:600;margin-bottom:6px">اختر الفصل:</div><div class="rp-options">${classes.map(c=>`<button class="rp-opt" onclick="onRecipientClassChange('${c}')">${c}</button>`).join("")}</div></div>`;
    }else{
      const stu=STUS.filter(s=>s.cls===G.compRecipientClass);
      const allSel=stu.length>0&&stu.every(s=>G.compSelectedStudents.includes(s.id));
      h=`<div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;flex-wrap:wrap;gap:6px">
          <div style="font-size:.72rem;color:var(--text3);font-weight:600">الفصل: <strong style="color:var(--royal)">${G.compRecipientClass}</strong> (${stu.length} طالب)</div>
          <div style="display:flex;gap:6px">
            <button onclick="onRecipientClassChange('')" style="background:none;border:1px solid #c5cae9;border-radius:7px;font-family:inherit;font-size:.64rem;padding:2px 8px;cursor:pointer;color:var(--text3)">← تغيير الفصل</button>
            <button onclick="${allSel?"clearClassStudents":"selectAllClassStudents"}('${G.compRecipientClass}')" style="background:none;border:1px solid ${allSel?"#ffcdd2":"#c5cae9"};border-radius:7px;font-family:inherit;font-size:.64rem;padding:2px 8px;cursor:pointer;color:${allSel?"var(--err)":"var(--royal-l)"}">
              ${allSel?"إلغاء الكل":"تحديد الكل"}
            </button>
          </div>
        </div>
        <div class="rp-options" style="max-height:180px;overflow-y:auto;padding:4px">
          ${stu.length===0
            ?`<div style="color:var(--text3);font-size:.78rem;padding:8px">لا توجد طلاب في هذا الفصل</div>`
            :stu.map(s=>{const sel=G.compSelectedStudents.includes(s.id);return`<button class="rp-opt ${sel?"on":""}" onclick="toggleStudentRecipient('${s.id}')">${x(s.name)} <span style="opacity:.6;font-size:.6rem">${s.cls}</span></button>`;}).join("")}
        </div>
      </div>`;
    }
  }else if(G.compRecipientType==="teacher"){
    const tea=groups.staff.filter(r=>{const u=USERS[r.email];return u&&u.role==="teacher";});
    h=`<div class="rp-options" style="max-height:160px;overflow-y:auto;padding:4px">
      ${tea.map(r=>{const sel=G.compRecipients.includes(r.email);return`<button class="rp-opt ${sel?"on":""}" onclick="toggleTeacherRecipient('${r.email}')">${x(r.name)}</button>`;}).join("")}
    </div>`;
  }
  secondaryEl.innerHTML=h;
  const sb=modal.querySelector(".btn.b-p");
  if(sb)sb.textContent=G.compToAll?"إرسال للجميع 📢":G.compRecipients.length>1?`إرسال (${G.compRecipients.length})`:"إرسال";
  const st=modal.querySelector("#compStatus");
  if(st){
    if(!G.compRecipientType)st.innerHTML=`<div style="font-size:.72rem;color:var(--text3);margin-top:4px">اختر نوع المستلم أولاً</div>`;
    else if(G.compRecipients.length===0&&!G.compToAll)st.innerHTML=`<div style="font-size:.72rem;color:var(--err);margin-top:4px">⚠️ يرجى اختيار مستلم</div>`;
    else if(G.compToAll)st.innerHTML=`<div style="font-size:.72rem;color:var(--gold);margin-top:4px;font-weight:600">📢 سيُرسل للجميع</div>`;
    else st.innerHTML=`<div style="font-size:.72rem;color:var(--ok);margin-top:4px;font-weight:600">✓ تم اختيار ${G.compRecipients.length} مستلم</div>`;
  }
}
// ===== END MESSAGING FILTER FUNCTIONS =====

/* ── MESSAGES PAGE ── */
function pgMessages(){
  const myEmail=G.user.email;
  const convs=buildConvList(myEmail);
  const ac=G.activeConvKey;
  const activeConv=ac?convs.find(c=>c.key===ac):null;
  if(ac&&activeConv) activeConv.msgs.forEach(m=>markRead(m.id,myEmail));
  const groups=recipientGroups(myEmail);
  const hasBroadcast=canBroadcast(myEmail);
  const totalUnread=convs.reduce((s,c)=>s+c.unread,0);

  return `<div class="msg-layout">
    <!-- Conversation list sidebar -->
    <div class="msg-sidebar">
      <div class="msg-sidebar-head">
        <div class="msg-sidebar-title">💬 الرسائل ${totalUnread>0?`<span class="msg-unread-badge">${totalUnread}</span>`:""}</div>
        <button class="new-msg-btn" title="رسالة جديدة" onclick="openComposer()">✏️</button>
      </div>
      <div class="conv-list">
        ${convs.length===0?`<div style="text-align:center;padding:28px 16px;color:var(--text3);font-size:.8rem">📭 لا توجد رسائل بعد<br><br><button class="btn b-p b-s" onclick="openComposer()">إرسال أول رسالة</button></div>`:""}
        ${convs.map(c=>{
          const isParentConv=c.other&&c.other.startsWith("parent_");
          const isBC=c.key==="broadcast";
          let info;
          if(isBC) info={name:"📢 إشعار عام",role:"للجميع",av:"av-p"};
          else if(isParentConv){const s=stuFromParentEmail(c.other);info={name:"👨‍👩‍👧 "+(s?s.parentName:"ولي أمر"),role:s?"ولي أمر "+s.name:"",av:"av-o"};}
          else info=userInfo(c.other);
          const isActive=c.key===ac;
          return `<div class="conv-item ${isActive?"active":""} ${c.unread?"unread":""}" data-ck="${x(c.key)}" onclick="openConvEl(this)">
            <div class="conv-av ${info.av}" style="width:38px;height:38px;font-size:.72rem">
              ${isBC?"📢":isParentConv?"👨‍👩‍👧":ini(info.name)}
              ${c.unread?`<div class="conv-unread-dot"></div>`:""}
            </div>
            <div class="conv-meta">
              <div class="conv-name">${x(info.name)}</div>
              <div class="conv-preview">${x(c.latest.subject||c.latest.body.substring(0,38))}</div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0">
              <div class="conv-time">${fmtTime(c.latest.time)}</div>
              ${c.unread?`<div class="msg-unread-badge">${c.unread}</div>`:""}
            </div>
          </div>`;
        }).join("")}
      </div>
    </div>

    <!-- Main chat area -->
    <div class="msg-main">
      ${ac&&activeConv ? renderConvView(ac, activeConv, myEmail) : renderMsgEmpty()}
    </div>
  </div>

  <!-- New Message Modal -->
  <div id="newMsgModal" class="mo H" onclick="if(event.target===this)closeComposer()">
    <div class="mo-box" style="max-height:88vh;overflow-y:auto">
      <div class="mo-drag"></div>
      <div class="mo-title">✏️ رسالة جديدة <button class="mo-close" onclick="closeComposer()">✕</button></div>

      <div style="margin-bottom:14px">
        <div class="rp-title" style="margin-bottom:8px">📤 إرسال إلى:</div>
        <div class="ff" style="margin-bottom:10px">
          <label class="fl">نوع المستلم</label>
          <select class="fs" onchange="onRecipientTypeChange(this.value)">
            <option value="">— اختر نوع المستلم —</option>
            ${hasBroadcast?`<option value="broadcast" ${G.compRecipientType==="broadcast"?"selected":""}>📢 بث للجميع</option>`:""}
            ${groups.staff.some(r=>{const u=USERS[r.email];return u&&u.role==="superadmin";})?`<option value="superadmin" ${G.compRecipientType==="superadmin"?"selected":""}>🔑 مدير النظام</option>`:""}
            ${groups.staff.some(r=>{const u=USERS[r.email];return u&&u.role==="schooladmin";})?`<option value="schooladmin" ${G.compRecipientType==="schooladmin"?"selected":""}>🏫 مدير المدرسة</option>`:""}
            ${groups.staff.some(r=>{const u=USERS[r.email];return u&&u.role==="teacher";})?`<option value="teacher" ${G.compRecipientType==="teacher"?"selected":""}>👨‍🏫 المعلمون</option>`:""}
            ${groups.parents.length>0?`<option value="student" ${G.compRecipientType==="student"?"selected":""}>👨‍🎓 الطلاب (أولياء الأمور)</option>`:""}
          </select>
        </div>
        <div id="composerSecondary"></div>
        <div id="compStatus"><div style="font-size:.72rem;color:var(--text3);margin-top:4px">اختر نوع المستلم أولاً</div></div>
      </div>

      <div class="ff">
        <label class="fl">الموضوع</label>
        <input class="fi" id="compSubj" placeholder="موضوع الرسالة" value="${x(G.compSubject)}" oninput="G.compSubject=this.value">
      </div>
      <div class="ff">
        <label class="fl">نص الرسالة *</label>
        <textarea class="fi" id="compBody" placeholder="اكتب رسالتك هنا..." rows="4" style="resize:vertical" oninput="G.compBody=this.value">${x(G.compBody)}</textarea>
      </div>

      <div class="bgrp" style="margin-top:8px">
        <button class="btn b-p" style="flex:1" onclick="sendMsg()">📤 إرسال ${G.compToAll?"للجميع":G.compRecipients.length>1?`(${G.compRecipients.length} مستلمين)`:""}</button>
        <button class="btn b-o" onclick="closeComposer()">إلغاء</button>
      </div>
    </div>
  </div>`;
}

function renderMsgEmpty(){
  return `<div class="msg-empty">
    <div class="msg-empty-icon">💬</div>
    <div style="font-size:.88rem;font-weight:700;color:var(--text2)">اختر محادثة للبدء</div>
    <div style="font-size:.78rem;color:var(--text3)">أو أنشئ رسالة جديدة</div>
    <button class="btn b-p" style="margin-top:8px" onclick="openComposer()">✏️ رسالة جديدة</button>
  </div>`;
}
function selectAllParents(){
  const me=G.user.email;
  const groups=recipientGroups(me);
  groups.parents.forEach(r=>{ if(!G.compRecipients.includes(r.email)) G.compRecipients.push(r.email); });
  setpg("messages"); setTimeout(()=>showM("newMsgModal"),30);
}
function clearAllParents(){
  const me=G.user.email;
  const groups=recipientGroups(me);
  const pEmails=new Set(groups.parents.map(r=>r.email));
  G.compRecipients=G.compRecipients.filter(e=>!pEmails.has(e));
  setpg("messages"); setTimeout(()=>showM("newMsgModal"),30);
}

function renderConvView(key, conv, myEmail){
  const isBC=key==="broadcast";
  const isParentConv=!isBC && conv.other && conv.other.startsWith("parent_");
  const otherEmail=isBC?"broadcast":conv.other;

  // Determine contact info
  let otherInfo;
  if(isBC) otherInfo={name:"📢 إشعار عام",role:"للجميع",av:"av-p"};
  else otherInfo=userInfo(otherEmail);

  // Find linked student for parent convs
  const linkedStu=isParentConv?stuFromParentEmail(otherEmail):null;

  const msgs=[...conv.msgs].sort((a,b)=>new Date(a.time)-new Date(b.time));
  // Broadcasts are read-only; parent convs are always replyable
  const canReply=!isBC;

  // sender label: map parent_ email to name, staff to their name
  const senderLabel=fromId=>{
    if(fromId===myEmail) return "أنت";
    if(fromId.startsWith("parent_")){const s=stuFromParentEmail(fromId);return s?"ولي أمر "+s.name:"ولي الأمر";}
    const u=USERS[fromId]; return u?u.name:fromId;
  };

  return `
    <div class="msg-topbar">
      <div class="conv-av ${otherInfo.av}" style="width:40px;height:40px;font-size:.8rem">
        ${isBC?"📢":isParentConv?"👨‍👩‍👧":ini(otherInfo.name)}
      </div>
      <div class="msg-contact-info">
        <div class="msg-contact-name">${x(otherInfo.name)}</div>
        <div class="msg-contact-role">
          ${x(otherInfo.role)}
          ${isParentConv&&linkedStu?` — ${x(linkedStu.cls)} | غياب: ${linkedStu.abs} يوم`:""}
          ${isBC?" — يراها جميع المستخدمين":""}
        </div>
      </div>
      <div style="display:flex;gap:7px;flex-shrink:0">
        ${isParentConv&&linkedStu?`<button class="btn b-g b-s" onclick="quickMsgParent('${linkedStu.id}')" title="رسالة تنبيه سريعة">⚡ تنبيه</button>`:""}
        ${canReply?`<button class="btn b-o b-s" onclick="replyTo('${otherEmail}')">↩️ رد</button>`:""}
      </div>
    </div>
    <div class="msg-body" id="msgBody">
      ${msgs.length===0?`<div style="text-align:center;padding:40px;color:var(--text3);font-size:.82rem">ابدأ المحادثة بإرسال رسالة ↓</div>`:""}
      ${msgs.map(m=>{
        const mine=m.fromId===myEmail;
        const senderInfo=userInfo(m.fromId);
        const sLabel=senderLabel(m.fromId);
        return `<div style="display:flex;flex-direction:column;${mine?"align-items:flex-end":"align-items:flex-start"}">
          ${m.subject?`<div style="font-size:.68rem;color:var(--text3);margin-bottom:3px;${mine?"text-align:left":""};max-width:72%">📌 ${x(m.subject)}</div>`:""}
          <div class="bubble-wrap ${mine?"mine":"theirs"}">
            ${!mine?`<div class="bubble-av ${senderInfo.av}" title="${x(sLabel)}">${isParentConv&&!mine?"👨‍👩‍👧":ini(senderInfo.name)}</div>`:""}
            <div>
              <div class="bubble ${mine?"mine":"theirs"}">${x(m.body).replace(/\n/g,"<br>")}</div>
              <div class="bubble-time ${mine?"mine":""}">${fmtTimeFull(m.time)}</div>
            </div>
            ${mine?`<div class="bubble-av ${senderInfo.av}">${ini(senderInfo.name)}</div>`:""}
          </div>
        </div>`;
      }).join("")}
    </div>
    ${canReply?`
    <div class="msg-composer">
      ${isParentConv?`<div style="background:#fff8e1;border-radius:8px;padding:6px 10px;margin-bottom:8px;font-size:.72rem;color:#e65100;font-weight:600;display:flex;align-items:center;gap:6px"><span>🔒</span>هذه المحادثة محمية — الرسالة ستصل لولي أمر ${linkedStu?x(linkedStu.name):"الطالب"} فقط</div>`:""}
      <div class="composer-row">
        <textarea class="composer-input" id="replyInput" placeholder="${isParentConv?"اكتب رسالتك لولي الأمر...":"اكتب ردك هنا..."}" rows="1"
          oninput="this.style.height='auto';this.style.height=this.scrollHeight+'px'"
          onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendReply('${otherEmail}')}"></textarea>
        <button class="send-btn" onclick="sendReply('${otherEmail}')">➤</button>
      </div>
      <div style="font-size:.65rem;color:var(--text3);margin-top:5px;text-align:left">Enter للإرسال • Shift+Enter لسطر جديد</div>
    </div>`:`
    <div class="msg-composer" style="background:#fafbff">
      <div style="text-align:center;font-size:.78rem;color:var(--text3);padding:6px">
        📢 رسائل الإشعار العام للقراءة فقط
        ${canBroadcast(myEmail)?`— <button onclick="openComposer()" style="background:none;border:none;color:var(--royal-l);font-family:inherit;font-size:.78rem;cursor:pointer;font-weight:600">إنشاء إشعار جديد</button>`:""}
      </div>
    </div>`}`;
}

/* ── ACTIONS ── */
function openConvEl(el){
  const key=(el.getAttribute("data-ck")||"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/__p__/g,"|");
  openConv(key);
}
function openConv(key){
  G.activeConvKey=key;
  G.composerOpen=false;
  setpg("messages");
  setTimeout(()=>{const b=document.getElementById("msgBody");if(b)b.scrollTop=b.scrollHeight;},80);
}

function openComposer(){
  G.composerOpen=true;
  G.compRecipients=[];G.compToAll=false;G.compSubject="";G.compBody="";
  G.compRecipientType="";G.compRecipientClass="";G.compSelectedStudents=[];
  setpg("messages");
  setTimeout(()=>showM("newMsgModal"),30);
}

function closeComposer(){
  G.composerOpen=false;
  G.compRecipients=[];G.compToAll=false;G.compSubject="";G.compBody="";
  G.compRecipientType="";G.compRecipientClass="";G.compSelectedStudents=[];
  hideM("newMsgModal");
}

function toggleBroadcast(){
  G.compToAll=!G.compToAll;
  if(G.compToAll) G.compRecipients=[];
  _refreshComposerModal();
}

function toggleRecip(email){
  if(G.compToAll) return;
  const idx=G.compRecipients.indexOf(email);
  if(idx>=0) G.compRecipients.splice(idx,1); else G.compRecipients.push(email);
  _refreshComposerModal();
}

/* Refresh just the recipient buttons inside the open modal without a full setpg */
function _refreshComposerModal(){
  const modal=document.getElementById("newMsgModal");
  if(!modal||modal.classList.contains("H")){
    setpg("messages");setTimeout(()=>showM("newMsgModal"),30);return;
  }
  // Update visual state of all rp-opt buttons
  modal.querySelectorAll(".rp-opt:not(.broadcast)").forEach(btn=>{
    const oc=btn.getAttribute("onclick")||"";
    const m=oc.match(/toggleRecip\(['"]([^'"]+)['"]\)/);
    if(m){
      const active=G.compRecipients.includes(m[1])&&!G.compToAll;
      btn.classList.toggle("on",active);
      btn.textContent=(active?"✓ ":"")+btn.textContent.replace(/^✓ /,"");
      btn.disabled=!!G.compToAll;
    }
  });
  const bcast=modal.querySelector(".rp-opt.broadcast");
  if(bcast){bcast.classList.toggle("on",G.compToAll);bcast.textContent=(G.compToAll?"✓ ":"")+bcast.textContent.replace(/^✓ /,"");}
  // Update send button label
  const sendBtn=modal.querySelector(".btn.b-p");
  if(sendBtn)sendBtn.textContent=`📤 إرسال ${G.compToAll?"للجميع":G.compRecipients.length>1?`(${G.compRecipients.length} مستلمين)`:""}`.trim();
  // Update status text
  const statusEl=modal.querySelector("#compStatus");
  if(statusEl){
    if(G.compRecipients.length===0&&!G.compToAll)statusEl.innerHTML='<div style="font-size:.72rem;color:var(--err);margin-top:4px">⚠️ يرجى تحديد مستلم واحد على الأقل</div>';
    else if(G.compRecipients.length>0&&!G.compToAll)statusEl.innerHTML=`<div style="font-size:.72rem;color:var(--ok);margin-top:4px;font-weight:600">✅ تم تحديد ${G.compRecipients.length} مستلم</div>`;
    else statusEl.innerHTML='';
  }
}

function sendMsg(){
  const body=(document.getElementById("compBody")?.value||G.compBody).trim();
  const subj=(document.getElementById("compSubj")?.value||G.compSubject).trim();
  if(!body){showToast('يرجى كتابة نص الرسالة','t-warn');return;}
  if(!G.compToAll&&G.compRecipients.length===0){showToast('يرجى تحديد مستلم واحد على الأقل','t-warn');return;}
  const myEmail=G.user.email;
  const ts=new Date().toISOString();

  if(MSGS.length>500) MSGS.splice(0, MSGS.length-500);
  if(G.compToAll){
    MSGS.push({id:"m"+(++MSG_ID_CTR),fromId:myEmail,toIds:[],toAll:true,subject:subj,body:body,time:ts,readBy:[myEmail]});
    G.activeConvKey="broadcast";
  } else {
    // separate isolated message per recipient (prevents data leakage between parents)
    G.compRecipients.forEach((toId,idx)=>{
      MSGS.push({id:"m"+(++MSG_ID_CTR),fromId:myEmail,toIds:[toId],toAll:false,subject:subj,body:body,time:ts,readBy:[myEmail]});
    });
    // open the last single conv if only one recipient
    G.activeConvKey=G.compRecipients.length===1
      ? [myEmail,G.compRecipients[0]].sort().join("|")
      : null;
  }
  dbSave();
  closeComposer();
  setpg("messages");
  setTimeout(()=>{const b=document.getElementById("msgBody");if(b)b.scrollTop=b.scrollHeight;},80);
}

function sendReply(toEmail){
  const inp=document.getElementById("replyInput");
  const body=(inp?.value||"").trim();
  if(!body) return;
  const myEmail=G.user.email;
  const newMsg={
    id:"m"+(++MSG_ID_CTR),
    fromId:myEmail,
    toIds:[toEmail],
    toAll:false,
    subject:"",
    body:body,
    time:new Date().toISOString(),
    readBy:[myEmail]
  };
  MSGS.push(newMsg);
  dbSave();
  G.activeConvKey=[myEmail,toEmail].sort().join("|");
  setpg("messages");
  setTimeout(()=>{const b=document.getElementById("msgBody");if(b)b.scrollTop=b.scrollHeight;},80);
}

function replyTo(toEmail){
  G.compRecipients=[toEmail];
  G.compToAll=false;G.compSubject="";G.compBody="";
  setpg("messages");
  setTimeout(()=>showM("newMsgModal"),30);
}

/* quick shortcut: open composer pre-filled for a specific parent */
function quickMsgParent(stuId){
  const s=STUS.find(z=>z.id===stuId);
  if(!s)return;
  G.compRecipients=[parentEmail(stuId)];
  G.compToAll=false;
  G.compSubject="تنبيه بشأن غياب الطالب "+s.name;
  G.compBody="عزيزي ولي أمر الطالب "+s.name+"،\nنُفيدكم بأن ابنكم تجاوز الحد المسموح من أيام الغياب ("+s.abs+" يوماً).\nيُرجى التواصل مع إدارة المدرسة في أقرب فرصة.\n\nمع التحيات،\nإدارة المدرسة";
  setpg("messages");
  setTimeout(()=>showM("newMsgModal"),30);
}

/* ══ END MESSAGING ══ */

/* ══════════════════════════════════════════════════
   8. DARK MODE
   ══════════════════════════════════════════════════ */
function toggleDarkMode(){
  G.darkMode=!G.darkMode;
  applyDarkMode();
  localStorage.setItem('darkMode',G.darkMode?'1':'0');
}
function applyDarkMode(){
  document.documentElement.setAttribute('data-theme', G.darkMode?'dark':'light');
  // Update toggle button state is handled by CSS
}

/* ══════════════════════════════════════════════════
   9. QR CODE ATTENDANCE SCANNER
   ══════════════════════════════════════════════════ */
let qrStream=null;
let qrScanning=false;
let qrAnimFrame=null;
let qrLastResult=null;
let qrResultTimeout=null;

function openQRScanner(){
  showM('qrScannerM');
  setTimeout(startQRCamera, 100);
}

function closeQRScanner(){
  stopQRCamera();
  hideM('qrScannerM');
  qrLastResult=null;
  renderQRResult(null);
}

async function startQRCamera(){
  const video=document.getElementById('qrVideo');
  const status=document.getElementById('qrStatus');
  if(!video) return;

  // Check for BarcodeDetector API (modern browsers)
  if(!('BarcodeDetector' in window)){
    if(status) status.innerHTML='<div class="qr-err">⚠️ المتصفح لا يدعم مسح QR مباشرةً.<br>استخدم Chrome 90+ على Android أو جرب الإدخال اليدوي أدناه</div>';
    return;
  }

  try{
    qrStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:640},height:{ideal:480}}});
    video.srcObject=qrStream;
    video.play();
    if(status) status.innerHTML='<div class="qr-wait">📷 جاهز للمسح — وجّه الكاميرا نحو QR Code الطالب</div>';
    qrScanning=true;
    scanQRFrame();
  }catch(e){
    if(status) status.innerHTML=`<div class="qr-err">❌ تعذر فتح الكاميرا: ${e.message}<br>جرب الإدخال اليدوي أدناه</div>`;
  }
}

async function scanQRFrame(){
  if(!qrScanning) return;
  const video=document.getElementById('qrVideo');
  if(!video||video.readyState!==4){qrAnimFrame=requestAnimationFrame(scanQRFrame);return;}

  try{
    const detector=new BarcodeDetector({formats:['qr_code']});
    const barcodes=await detector.detect(video);
    if(barcodes.length>0){
      const val=barcodes[0].rawValue;
      if(val!==qrLastResult){
        qrLastResult=val;
        processQRScan(val);
      }
    }
  }catch(e){}

  if(qrScanning) qrAnimFrame=requestAnimationFrame(scanQRFrame);
}

function stopQRCamera(){
  qrScanning=false;
  if(qrAnimFrame) cancelAnimationFrame(qrAnimFrame);
  if(qrStream) qrStream.getTracks().forEach(t=>t.stop());
  qrStream=null;
  const video=document.getElementById('qrVideo');
  if(video) video.srcObject=null;
}

function processQRScan(val){
  // Try to find student by ID (QR contains student ID)
  const stuId=val.trim();
  const stu=STUS.find(s=>s.id===stuId);
  const status=document.getElementById('qrStatus');
  // Determine attendance mode: on qr-scanner page use role to pick input store
  const attMode=G.pg==='take-attendance'?'tea'
    :(G.pg==='admin-attendance'?'ad'
    :(G.user?.role==='schooladmin'?'ad':'tea'));
  const inp=attMode==='tea'?G.attInp:G.adAttInp;

  if(stu){
    const prevStatus=inp?inp[stuId]:null;
    if(inp) inp[stuId]='حاضر';

    // Visual feedback
    if(status) status.innerHTML=`<div class="qr-ok">
      ✅ تم تسجيل حضور: <strong>${stu.name}</strong><br>
      <span style="font-size:.76rem">${stu.cls} — ${stuId}</span>
    </div>`;

    // Play success sound (optional)
    try{const a=new AudioContext();const o=a.createOscillator();const g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=880;g.gain.setValueAtTime(0.3,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+0.3);o.start();o.stop(a.currentTime+0.3);}catch(e){}

    // Update QR list display
    renderQRScanList();

    // Reset last result after delay to allow rescanning
    clearTimeout(qrResultTimeout);
    qrResultTimeout=setTimeout(()=>{qrLastResult=null;},2500);

    // Live-update attendance page if open
    if(attMode) updateRowUI(attMode,stuId,inp);

  } else {
    if(status) status.innerHTML=`<div class="qr-err">❌ لم يُعثر على طالب بهذا الرقم: <strong>${val}</strong></div>`;
    clearTimeout(qrResultTimeout);
    qrResultTimeout=setTimeout(()=>{qrLastResult=null;},1500);
  }
}

function manualQRInput(){
  const inp=document.getElementById('qrManualInput');
  if(!inp||!inp.value.trim()) return;
  processQRScan(inp.value.trim());
  inp.value='';
}

function renderQRScanList(){
  const listEl=document.getElementById('qrScanList');
  if(!listEl) return;
  // Determine attendance input based on current page OR user role
  const attMode=G.pg==='take-attendance'?'tea':(G.pg==='admin-attendance'?'ad':(G.user?.role==='schooladmin'?'ad':'tea'));
  const inp=attMode==='tea'?G.attInp:G.adAttInp;
  // Role-aware: teacher sees only their students
  const myClasses=G.user?.classes||[];
  const relevantStus=G.user?.role==='teacher'
    ? STUS.filter(s=>myClasses.includes(s.cls))
    : STUS;
  const scanned=relevantStus.filter(s=>inp[s.id]==='حاضر');
  listEl.innerHTML=scanned.length===0
    ?'<div style="text-align:center;color:var(--text3);font-size:.78rem;padding:12px">لا يوجد طلاب مسجلون بعد</div>'
    :scanned.map(s=>`<div style="display:flex;align-items:center;gap:8px;padding:7px 10px;background:var(--bg);border-radius:8px">
        <div class="av av36 av-b" style="font-size:.66rem">${ini(s.name)}</div>
        <div style="flex:1"><div style="font-size:.8rem;font-weight:700">${x(s.name)}</div><div style="font-size:.68rem;color:var(--text3)">${s.cls}</div></div>
        <span style="color:var(--ok);font-size:.8rem;font-weight:700">✅</span>
      </div>`).join('');
  const countEl=document.getElementById('qrScanCount');
  if(countEl) countEl.textContent=`${scanned.length} / ${relevantStus.length} طالب`;
}

function pgQRScanner(){
  return `
    <div class="card">
      <div class="ch"><div class="ct">📷 تسجيل الحضور بـ QR Code</div>
        <button class="btn b-p b-s" onclick="openQRScanner()">📸 فتح الكاميرا</button>
      </div>
      <div class="al al-i" style="margin-bottom:14px">
        <span>ℹ️</span>
        <div class="al-text">
          <div class="al-bold">كيفية الاستخدام</div>
          <div>1. اطبع QR Code لكل طالب يحتوي على رقم هويته</div>
          <div>2. افتح الكاميرا وامسح الكود لتسجيل الحضور تلقائياً</div>
          <div>3. أو استخدم الإدخال اليدوي إن لم تتوفر كاميرا</div>
        </div>
      </div>

      <!-- QR Codes Generator -->
      <div class="ch" style="margin-bottom:12px"><div class="ct" style="font-size:.86rem">🏷️ بطاقات QR للطلاب</div>
        <button class="btn b-g b-s" onclick="printQRCards()">🖨️ طباعة الكل</button>
      </div>
      <div id="qrCardsGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(160px,100%),1fr));gap:12px">
        ${(()=>{const myClasses=G.user.classes||[];const stuList=G.user.role==='teacher'?STUS.filter(s=>myClasses.includes(s.cls)):STUS;return stuList.map(s=>`
          <div id="qrCard_${s.id}" style="background:var(--card-bg);border:1.5px solid var(--border);border-radius:12px;padding:14px;text-align:center;box-shadow:var(--sh)">
            <div id="qrImg_${s.id}" style="margin:0 auto 8px;width:100px;height:100px"></div>
            <div style="font-size:.76rem;font-weight:800;color:var(--royal)">${x(s.name)}</div>
            <div style="font-size:.66rem;color:var(--text3);margin-top:2px">${s.cls} — ${s.id}</div>
          </div>`).join('')})()}
      </div>
    </div>

    <!-- QR Scanner Modal -->
    <div id="qrScannerM" class="mo H" onclick="if(event.target===this)closeQRScanner()"><div class="mo-box" style="max-width:420px">
      <div class="mo-drag"></div>
      <div class="mo-title">📷 مسح QR Code <button class="mo-close" onclick="closeQRScanner()">✕</button></div>
      <div class="qr-modal-body">
        <div class="qr-video-wrap">
          <video id="qrVideo" playsinline muted autoplay></video>
          <div class="qr-overlay"><div class="qr-frame"><div class="qr-scan-line"></div></div></div>
        </div>
        <div id="qrStatus" class="qr-result qr-wait">جاري تشغيل الكاميرا...</div>
        <div class="qr-manual-wrap">
          <input class="fi" id="qrManualInput" placeholder="إدخال رقم الهوية يدوياً..." style="flex:1" onkeydown="if(event.key==='Enter')manualQRInput()">
          <button class="btn b-p b-s" onclick="manualQRInput()">✅</button>
        </div>
        <div style="font-size:.76rem;font-weight:700;color:var(--text2);align-self:flex-start">
          تم المسح: <span id="qrScanCount">0 / ${STUS.length} طالب</span>
        </div>
        <div id="qrScanList" class="qr-cards-list" style="width:100%"></div>
        <div class="bgrp" style="width:100%">
          <button class="btn b-p" style="flex:1" onclick="saveQRAttendance()">💾 حفظ الحضور</button>
          <button class="btn b-o" onclick="closeQRScanner()">إغلاق</button>
        </div>
      </div>
    </div></div>`;
}

function saveQRAttendance(){
  const attMode=G.pg==='take-attendance'?'tea':(G.pg==='admin-attendance'?'ad':'tea');
  if(attMode==='tea') saveA();
  else saveAdA();
  closeQRScanner();
  showToast('✅ تم حفظ سجل الحضور','t-ok');
}

function printQRCards(){
  // Create a hidden iframe for printing to avoid popup blockers
  let iframe=document.getElementById('qrPrintFrame');
  if(!iframe){iframe=document.createElement('iframe');iframe.id='qrPrintFrame';iframe.style.cssText='position:fixed;left:-9999px;width:210mm;height:0;border:none';document.body.appendChild(iframe);}
  const win=iframe.contentWindow||window.open('','_blank');
  if(!win){showToast('⚠️ يرجى السماح بالنوافذ المنبثقة','t-warn');return;}
  const cards=STUS.map(s=>`
    <div style="display:inline-block;margin:8px;padding:12px;border:1px solid #ddd;border-radius:8px;text-align:center;width:150px;vertical-align:top">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
        ${generateSimpleQR(s.id)}
      </svg>
      <div style="font-size:10px;font-weight:bold;margin-top:6px;word-break:break-all">${s.name}</div>
      <div style="font-size:9px;color:#666">${s.cls} | ${s.id}</div>
    </div>`).join('');
  win.document.write(`<!DOCTYPE html><html><head><title>بطاقات QR</title><style>body{font-family:sans-serif}@media print{body{margin:0}}
  <style id="print-styles">
    .pdf-container { font-family: 'Cairo', sans-serif; direction: rtl; padding: 20px; background: #fff; color: #1a1a2e; }
    .pdf-header { text-align: center; margin-bottom: 20px; color: #1a237e; }
    .pdf-header h2 { margin: 0; font-size: 22px; }
    .pdf-header p { margin: 5px 0 0; color: #546e7a; font-size: 14px; }
    .pdf-table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px; }
    .pdf-table th, .pdf-table td { border: 1px solid #e0e0e0; padding: 8px; text-align: center; }
    .pdf-table th { background: #1a237e; color: #fff; font-weight: bold; }
    .pdf-table tr:nth-child(even) { background: #f8f9ff; }
    .pdf-footer { margin-top: 20px; text-align: center; font-size: 10px; color: #78909c; }

    .pr-stats { display: flex; gap: 10px; margin-bottom: 20px; justify-content: center; }
    .pr-stat { flex: 1; padding: 12px; border-radius: 8px; text-align: center; color: #fff; }
    .pr-bar-bg { background: #e0e0e0; height: 12px; border-radius: 6px; width: 100%; margin-bottom: 20px; position: relative; }
    .pr-bar-fg { background: #00897b; height: 100%; border-radius: 6px; text-align: center; color: #fff; font-size: 10px; line-height: 12px; font-weight: bold; }
  </style>
</style></head><body><h3 style="text-align:center;margin:12px">بطاقات QR الحضور</h3>${cards}</body></html>`);
  win.document.close();
  setTimeout(()=>win.print(),500);
}

function generateSimpleQR(data){
  // Simple visual QR placeholder — in production use a QR library
  // Creates a pattern based on ID for visual differentiation
  const seed=data.split('').reduce((a,c)=>a+c.charCodeAt(0),0);
  const cells=[];
  for(let r=0;r<10;r++){for(let c=0;c<10;c++){
    if(r<3&&c<3||r<3&&c>6||r>6&&c<3) {cells.push(`<rect x="${c*9}" y="${r*9}" width="9" height="9" fill="#000"/>`);continue;}
    if((r===1&&c>=1&&c<=2)||(r===2&&c===1)||(r===1&&c>=8)||(r===8&&c===1)) continue;
    const v=Math.sin(seed*r+c*7+r*c)>0.1;
    if(v) cells.push(`<rect x="${c*9}" y="${r*9}" width="9" height="9" fill="#000"/>`);
  }}
  return `<rect width="100" height="100" fill="#fff"/>${cells.join('')}`;
}

// Initialize QR codes using canvas (visual QR for display)
function initQRCards(){
  STUS.forEach(s=>{
    const el=document.getElementById(`qrImg_${s.id}`);
    if(!el) return;
    // Draw simple QR visual representation
    const canvas=document.createElement('canvas');
    canvas.width=100;canvas.height=100;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,100,100);
    ctx.fillStyle='#1a237e';
    // Draw finder patterns
    [[0,0],[0,7],[7,0]].forEach(([rx,cy])=>{ctx.fillRect(rx*10,cy*10,30,30);ctx.clearRect(rx*10+5,cy*10+5,20,20);ctx.fillRect(rx*10+10,cy*10+10,10,10);});
    // Draw data cells
    const seed=s.id.split('').reduce((a,c)=>a+c.charCodeAt(0),0);
    for(let r=0;r<10;r++){for(let c=0;c<10;c++){
      if((r<4&&c<4)||(r<4&&c>6)||(r>6&&c<4)) continue;
      if(Math.sin(seed*(r+1)*(c+1)+r*c*0.7)>0) {ctx.fillRect(c*10,r*10,9,9);}
    }}
    // Student ID text
    ctx.fillStyle='#1a237e';ctx.font='7px sans-serif';ctx.textAlign='center';ctx.fillText(s.id,50,98);
    el.innerHTML='';el.appendChild(canvas);
  });
}

/* ══ 11. IMPERSONATION ═══════════════════════════════════ */

function doImp(email,sName,sId){
  // For school admins: look up USERS first, fall back to creating a temporary session
  let u=USERS[email];
  if(!u){
    // School has no USERS entry yet - create temp session from SCHOOLS data
    const sch=SCHOOLS.find(s=>s.id===sId||s.email===email);
    if(!sch){showToast('⚠️ لا يوجد حساب لهذه المدرسة','t-warn');return;}
    u={role:"schooladmin",name:sch.admin,sId:sch.id,sName:sch.name,pw:sch.adminPw||""};
  }
  G.impStack.push({...G.user,_savedPg:G.pg});
  G.user={...u,email,sName:sName||u.sName,sId:u.sId||sId,impersonated:true};
  G.pg="dashboard";G.sc="dashboard";G.activeConvKey=null;G.compRecipients=[];
  G.attInp={};G.adAttInp={}; // Clear stale attendance data on impersonation
  showToast('👁️ دخول كمدير مدرسة: '+(sName||u.name),'t-ok');
  render();
}
function doImpTeacher(teaId){
  const t=TEAS.find(z=>z.id===teaId);if(!t)return;
  const teacherClasses=t.classes||[];
  // Get school info from current admin user
  const mySchool=SCHOOLS.find(s=>s.id===G.user.sId)||SCHOOLS[0];
  const fakeUser={
    role:"teacher",
    name:t.name,
    email:t.email,
    sId:G.user.sId,
    sName:mySchool?.name||G.user.sName||"المدرسة",
    classes:teacherClasses,
    impersonated:true,
    _impType:"teacher",
    _teaId:teaId
  };
  G.impStack.push({...G.user, _savedPg:G.pg});
  G.user=fakeUser;
  // Set tCls to first teacher class
  if(teacherClasses.length) G.tCls=teacherClasses[0];
  G.pg="dashboard";G.sc="dashboard";
  G.attInp={};
  G.activeConvKey=null;G.compRecipients=[];
  showToast('👁️ دخول كمعلم: '+t.name,'t-ok');
  addNotif('info','👩‍🏫','دخلت كمعلم: '+t.name);
  render();
}
function doImpStudent(stuId){
  const s=STUS.find(z=>z.id===stuId);if(!s)return;
  G.impStack.push({_backToDashboard:true,...G.user,_savedPg:G.pg});
  // Use V2 Parent Portal
  G.parentAccount = { name: s.parentName || "ولي أمر " + s.name, stuIds: [stuId] };
  G.parentPg = "home";
  G.sc="parentPortal";
  showToast('👁️ معاينة بوابة ولي أمر: '+s.name,'t-ok');
  render();
}
function stopImp(){
  if(!G.impStack.length)return;
  stopQRCamera();
  const prev=G.impStack.pop();
  if(prev&&prev._backToDashboard){
    const {_backToDashboard,_savedPg,...realUser}=prev;
    G.user=realUser;G.sc="dashboard";G.pg=_savedPg||"dashboard";
  } else {
    const {_savedPg,...realUser}=prev;
    G.user=realUser;G.sc="dashboard";G.pg=_savedPg||"dashboard";
  }
  G.activeConvKey=null;G.compRecipients=[];
  G.attInp={};G.adAttInp={}; // Clear stale attendance on return
  render();
}


/* ══ 12. AUTH & LOGOUT ═══════════════════════════════════ */

function doLogout(){
  stopQRCamera();
  G.user=null;G.impStack=[];G.sc="landing";G.pg="dashboard";
  G.attInp={};G.adAttInp={};G.activeConvKey=null;G.compRecipients=[];G.compToAll=false;
  G.tCls="5A";G.attOk=false;G.adCls="all";G.adAttOk=false;
  G.stuQ="";G.parentId="";G.parentRes=null;G.parentErr="";
  G.authEmail="";G.authPass="";G.authErr="";
  G.composerOpen=false;G.compSubject="";G.compBody="";
  G.analMetric="att";
  G.parentOpenMsgId=null;G.editSchId=null;G.editStuId=null;G.editTeaId=null;
  G.attLogCls="all";G.attLogQ="";G.attLogSort="all";G.attLogPeriod="all";G.attLogFrom="";G.attLogTo="";G.schQ="";G.teaQ="";
  G.repSortField="att";G.repSortDir="desc";G.repCls="all";
  G.showPwAuth=false;G.settingsShowPw=false;G.settingsSaved=false;
  G.calMonth=new Date().getMonth();G.calYear=new Date().getFullYear();G.calStuId=null;
  G.analCls="all";G.schedCls="5A";G.schedDay="الأحد";G.schedEditId=null;G.schedEditDay=null;G.schedEditPeriod=null;
  G.parentAccount=null;G.parentPinErr="";G.parentPg="home";G.parentShowPin=false;
  G.ppRepPeriod={};G.ppRepFrom={};G.ppRepTo={};G.parentReplyTo=null;
  // darkMode persists across sessions intentionally
  render();
}

/* ══ 13. INIT & STARTUP ══════════════════════════════════ */

function syncStatsFromRecs(){
  STUS.forEach(s=>{
    const recs=RECS[s.id];
    if(!recs||!recs.length) return; // keep defaults if no records
    const pr=recs.filter(r=>r.s==="حاضر").length;
    const ab=recs.filter(r=>r.s==="غائب بدون عذر"||r.s==="غائب بعذر").length;
    s.att=Math.round(pr/recs.length*100);
    s.abs=ab;
    // Update status to most recent record
    if(recs[0]&&recs[0].s) s.status=recs[0].s;
  });
}

function pruneOldRecs(){
  // تم إيقاف الحذف التلقائي للحفاظ على بيانات الاختبار القديمة
  return;
}
function _startApp(){
// Apply dark mode immediately before render to prevent flash
applyDarkMode();

// Load persisted data
(function initStorage(){
  notifLoad();
  const savedAt = dbLoad();
  if(savedAt){
    const ago = Math.round((Date.now()-savedAt)/1000);
    const agoStr = ago<60?`${ago}ث`:(ago<3600?`${Math.round(ago/60)}د`:`${Math.round(ago/3600)}س`);
    console.log(`✅ Loaded from localStorage (saved ${agoStr} ago)`);
  }
})();

syncStatsFromRecs(); // Sync student stats from attendance records
  const lastPrune=localStorage.getItem("lastPrune_v1");
  const daysSince=lastPrune?(Date.now()-parseInt(lastPrune))/(864e5):999;
  if(daysSince>30){pruneOldRecs();localStorage.setItem("lastPrune_v1",Date.now());}
render();

// Show storage badge after render
setTimeout(()=>{
  const b=document.getElementById('storageBadge');
  if(b&&localStorage.getItem(DB_KEY)){b.style.display='inline-flex';b.innerHTML='💾 محفوظ محلياً';}
  refreshNotifBadge();
},100);

// Auto-generate absence notifications on load
setTimeout(()=>{
  if(G.user) generateAutoNotifs();
},300);

// Wrap mutation functions to auto-save
// Note: School/Student/Teacher CRUD functions call dbSave() internally - no patch needed


/* ══ SAFE BULK SELECTION (STUDENTS ONLY) ══ */
function _syncStuBulkUI() {
  const cbs = document.querySelectorAll('.cb-stu');
  const selCount = G.selStudents.length;

  // update individual checkboxes
  cbs.forEach(cb => { cb.checked = G.selStudents.includes(cb.dataset.id); });

  // update main UI elements
  const countEl = document.getElementById('bStuCount');
  if(countEl) countEl.textContent = selCount;

  const allCb = document.getElementById('bStuAll');
  if(allCb && cbs.length > 0) {
    allCb.checked = Array.from(cbs).every(c => c.checked);
  } else if(allCb) {
    allCb.checked = false;
  }

  const acts = document.getElementById('bStuActs');
  if(acts) {
    acts.style.opacity = selCount > 0 ? '1' : '0.5';
    acts.style.pointerEvents = selCount > 0 ? 'auto' : 'none';
  }
}

window.toggleAllStus = function(checkbox) {
  const cbs = document.querySelectorAll('.cb-stu');
  if(checkbox.checked) {
    const visibleIds = Array.from(cbs).map(c => c.dataset.id);
    G.selStudents = [...new Set([...G.selStudents, ...visibleIds])];
  } else {
    const visibleIds = Array.from(cbs).map(c => c.dataset.id);
    G.selStudents = G.selStudents.filter(id => !visibleIds.includes(id));
  }
  _syncStuBulkUI();
};

window.toggleOneStu = function(checkbox, id) {
  if(checkbox.checked) {
    if(!G.selStudents.includes(id)) G.selStudents.push(id);
  } else {
    G.selStudents = G.selStudents.filter(x => x !== id);
  }
  _syncStuBulkUI();
};

window.clearStuSel = function() {
  G.selStudents = [];
  _syncStuBulkUI();
};

window.bulkDelStus = function() {
  if(!G.selStudents.length) return;
  showConfirm(`سيتم مسح ${G.selStudents.length} طالب نهائياً. هل أنت متأكد؟`, function() {
    G.selStudents.forEach(id => {
      const si = STUS.findIndex(s => s.id === id);
      if(si >= 0) STUS.splice(si, 1);
      delete RECS[id];
      const pi = PARENTACCOUNTS.findIndex(p => p.stuIds.length === 1 && p.stuIds[0] === id);
      if(pi >= 0) PARENTACCOUNTS.splice(pi, 1);
      else PARENTACCOUNTS.forEach(p => { p.stuIds = p.stuIds.filter(sid => sid !== id); });
    });
    G.selStudents = [];
    dbSave();
    setpg('students');
    showToast('✅ تم حذف الطلاب المحددين','t-ok');
  });
};

window.bulkResetStuPins = function() {
  if(!G.selStudents.length) return;
  const newPin = prompt('أدخل كلمة المرور الموحدة الجديدة للطلاب المحددين:');
  if(!newPin) return;
  const pin = String(newPin).trim();
  if(!pin) return;

  let updated = 0;
  G.selStudents.forEach(id => {
    const acct = PARENT_ACCOUNTS.find(p => (p.stuIds || []).includes(id));
    if(acct){ acct.pin = pin; updated++; }
  });
  dbSave();
  showToast(`✅ تم توحيد كلمة المرور لـ ${updated} حساب`,'t-ok');
  clearStuSel();
};


// ============ TEACHER BULK ACTIONS ============
function _syncTeaBulkUI() {
  const cbs = document.querySelectorAll('.cb-tea');
  const selCount = G.selTeachers.length;
  cbs.forEach(cb => { cb.checked = G.selTeachers.includes(cb.dataset.id); });
  const countEl = document.getElementById('bTeaCount');
  if(countEl) countEl.textContent = selCount;
  const allCb = document.getElementById('bTeaAll');
  if(allCb && cbs.length > 0) {
    allCb.checked = Array.from(cbs).every(c => c.checked);
  } else if(allCb) {
    allCb.checked = false;
  }
  const acts = document.getElementById('bTeaActs');
  if(acts) {
    acts.style.opacity = selCount > 0 ? '1' : '0.5';
    acts.style.pointerEvents = selCount > 0 ? 'auto' : 'none';
  }
}

window.toggleAllTeas = function(checkbox) {
  const cbs = document.querySelectorAll('.cb-tea');
  if(checkbox.checked) {
    const visibleIds = Array.from(cbs).map(c => c.dataset.id);
    G.selTeachers = [...new Set([...G.selTeachers, ...visibleIds])];
  } else {
    const visibleIds = Array.from(cbs).map(c => c.dataset.id);
    G.selTeachers = G.selTeachers.filter(id => !visibleIds.includes(id));
  }
  setTimeout(_syncTeaBulkUI, 30);
};

window.toggleOneTea = function(checkbox, id) {
  if(checkbox.checked) {
    if(!G.selTeachers.includes(id)) G.selTeachers.push(id);
  } else {
    G.selTeachers = G.selTeachers.filter(x => x !== id);
  }
  _syncTeaBulkUI();
};

window.clearTeaSel = function() {
  G.selTeachers = [];
  _syncTeaBulkUI();
};

window.bulkDelTeas = function() {
  if(!G.selTeachers.length) return;
  showConfirm(`سيتم مسح ${G.selTeachers.length} معلم نهائياً. هل أنت متأكد؟`, function() {
    G.selTeachers.forEach(id => {
      const tea = TEAS.find(t => t.id === id);
      if(!tea) return;
      const i = TEAS.findIndex(t => t.id === id);
      if(i >= 0) TEAS.splice(i, 1);
      if(tea.email && USERS[tea.email] && USERS[tea.email].role === 'teacher') {
        delete USERS[tea.email];
      }
      SCHEDULE.forEach(e => { if(e.teacherId === id) e.teacherId = null; });
    });
    G.selTeachers = [];
    dbSave();
    setpg('teachers');
    showToast('✅ تم حذف المعلمين المحددين','t-ok');
  });
};

window.bulkResetTeaPws = function() {
  if(!G.selTeachers.length) return;
  const newPw = prompt('أدخل كلمة المرور الجديدة (6 أحرف على الأقل):');
  if(!newPw || newPw.trim().length < 6) {
    if(newPw !== null) showToast('⚠️ كلمة المرور قصيرة جداً (6 أحرف على الأقل)','t-warn');
    return;
  }
  const pw = newPw.trim();
  let updated = 0;
  G.selTeachers.forEach(id => {
    const tea = TEAS.find(t => t.id === id);
    if(!tea || !tea.email) return;
    if(USERS[tea.email]) { USERS[tea.email].pw = pw; updated++; }
  });
  dbSave();
  showToast('✅ تم تحديث كلمة المرور لـ ' + updated + ' معلم','t-ok');
  clearTeaSel();
};
// =============================================


// ══════════════ ATTENDANCE SELECTION ══════════════
window.toggleAttSel = function(prefix, id, checked){
  if(!G.attSel[prefix]) G.attSel[prefix]={};
  if(checked) G.attSel[prefix][id]=true;
  else delete G.attSel[prefix][id];
  _syncAttSelUI(prefix);
};
window.toggleAllAttSel = function(prefix, checkbox){
  if(!G.attSel[prefix]) G.attSel[prefix]={};
  const cbs=document.querySelectorAll(`.cb-att-sel[data-pfx="${prefix}"]`);
  if(checkbox.checked){
    cbs.forEach(cb=>{ G.attSel[prefix][cb.dataset.id]=true; cb.checked=true; });
  } else {
    cbs.forEach(cb=>{ cb.checked=false; });
    G.attSel[prefix]={};
  }
  _syncAttSelUI(prefix);
};
window.clearAttSel = function(prefix){
  G.attSel[prefix]={};
  document.querySelectorAll(`.cb-att-sel[data-pfx="${prefix}"]`).forEach(cb=>cb.checked=false);
  const a=document.getElementById(prefix+'SelAll'); if(a) a.checked=false;
  _syncAttSelUI(prefix);
};
function _syncAttSelUI(prefix){
  const sel=G.attSel[prefix]||{};
  const count=Object.keys(sel).length;
  const countEl=document.getElementById(prefix+'SelCount');
  if(countEl) countEl.textContent=count>0?count+' محدد':'الكل';
  const clearBtn=document.getElementById(prefix+'SelClearBtn');
  if(clearBtn) clearBtn.style.display=count>0?'inline-flex':'none';
  const allCb=document.getElementById(prefix+'SelAll');
  const cbs=document.querySelectorAll(`.cb-att-sel[data-pfx="${prefix}"]`);
  if(allCb&&cbs.length>0) allCb.checked=(count===cbs.length&&count>0);
  const labels={
    'حاضر':     ['✅ الكل حاضر',   '✅ المحدد حاضر'],
    'غائب':     ['❌ الكل غائب',   '❌ المحدد غائب'],
    'غائب بعذر':['📋 الكل بعذر',   '📋 المحدد بعذر'],
    'متأخر':    ['⏰ الكل متأخر',  '⏰ المحدد متأخر']
  };
  document.querySelectorAll(`.att-bulk-btn[data-pfx="${prefix}"]`).forEach(btn=>{
    const v=btn.dataset.val;
    if(labels[v]){
      // keep the ✓ suffix if present
      const hasTick=btn.textContent.trim().endsWith('✓');
      btn.textContent=labels[v][count>0?1:0]+(hasTick?' ✓':'');
    }
  });
}
// ══════════════════════════════════════════════════

window.addEventListener("resize",()=>{
  if(window.innerWidth>768){
    const sb=document.getElementById("mainSB");const ov=document.getElementById("sbOv");
    if(sb)sb.classList.remove("sb-open");if(ov)ov.classList.remove("on");document.body.style.overflow="";
  }
  if(G.sc==="dashboard"&&G.pg==="students")checkStuLayout();
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){
    togSB(false);
    document.querySelectorAll(".mo:not(.H)").forEach(m=>m.classList.add("H"));
    document.getElementById('notifPanel')?.remove();
  }
});

}
if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",_startApp);}else{_startApp();}
