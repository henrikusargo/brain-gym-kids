const {THEMES,ACTIVITIES,AGE,generate,generateMaze}=BrainFit;
const $=id=>document.getElementById(id);
const ages=[
  ['3','🧸','Explorer','#f7e8d3'],
  ['4','🌱','Discovery','#e0efda'],
  ['5','🎨','Adventure','#f6e1eb'],
  ['6','🚀','Challenge','#dce8fd'],
  ['adult','🧠','Brain Fitness','#e4e1fa'],
  ['senior','🌿','Active Mind','#dcefe6']
];
const levelNames=['Pengenalan','Eksplorasi','Pengembangan','Tantangan','Mahir'];
const AVATARS=['🧸','🦊','🐰','🦁','🐼','🦄','🚀','🌟','🐱','🐶','🧠','🌿'];
const CHEER_OK=['✨ Hebat! Benar sekali!','🌟 Pintar sekali!','🎉 Keren! Jawabanmu tepat!','👏 Mantap! Benar!','💫 Luar biasa!','🏆 Tepat sekali!','🥳 Bagus banget!','🌈 Cerdas sekali!'];
const CHEER_OK_VOICE=['Hebat! Benar sekali!','Pintar sekali!','Keren! Jawabanmu tepat!','Mantap! Benar!','Luar biasa!','Bagus banget!'];
const CHEER_TRY=['🌱 Hampir tepat! Ayo coba pilih gambar yang lain ya, kamu pasti bisa!','💪 Belum pas, ayo coba lagi pelan-pelan!','🔎 Yuk lihat sekali lagi, coba pilihan lainnya ya!'];
const CHEER_TRY_VOICE=['Hampir tepat! Ayo coba pilih gambar yang lain ya, kamu pasti bisa!','Belum pas, ayo coba lagi pelan-pelan!','Yuk coba pilihan yang lain, kamu pasti bisa!'];

let selectedAvatar='🦊';
let editingProfileId=null;
let hasUserInteracted=false;
['pointerdown','touchstart','keydown'].forEach(ev=>{
  window.addEventListener(ev,()=>{hasUserInteracted=true;},{once:true,passive:true});
});

// Default: mode='interactive', playLayout='single' (1 soal per layar), promptMode='visual' (otomatis untuk usia 3-5)
let state={
  age:'3',level:1,theme:'animals',activity:'pattern',pages:1,ink:'color',
  mode:'interactive',playLayout:'single',promptMode:'visual',promptModeManual:false,
  page:0,qIndex:0,sheets:[],answers:{},mem:{},checked:false,pageCelebrated:{},sylAge:'3'
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// === VOICE INSTRUCTIONS (WEB SPEECH API BAHASA INDONESIA) ===
let indoVoice=null;
function loadIndoVoice(){
  try{
    if(!('speechSynthesis' in window)) return;
    const vs=window.speechSynthesis.getVoices();
    indoVoice=vs.find(v=>/^id/i.test(v.lang))||vs.find(v=>/indones/i.test(v.name))||null;
  }catch{}
}
if('speechSynthesis' in window){
  loadIndoVoice();
  window.speechSynthesis.onvoiceschanged=loadIndoVoice;
}

function stopSpeech(){
  try{if('speechSynthesis' in window) window.speechSynthesis.cancel();}catch{}
}

function speakIndonesian(text, btnEl=null){
  if(!soundOn || !text) return;
  try{
    if(!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang='id-ID';
    if(indoVoice) u.voice=indoVoice;
    u.rate=0.92;
    u.pitch=1.08;
    u.volume=1;
    if(btnEl){
      btnEl.classList.add('speaking');
      u.onend=()=>btnEl.classList.remove('speaking');
      u.onerror=()=>btnEl.classList.remove('speaking');
    }
    window.speechSynthesis.speak(u);
  }catch{}
}

// === VISUAL CUES & KID-FRIENDLY SPOKEN PROMPTS (NON-READER FRIENDLY) ===
function getVisualCue(q){
  switch(q.id){
    case 'match':     return '👀 = ❓';
    case 'odd':       return '🔍 ≠ ❓';
    case 'pattern':   return '➡️ ➡️ ❓';
    case 'shadow':    return '👤 = ❓';
    case 'size':      return q.prompt.includes('BESAR') ? '🔎 ⬆️ (BESAR)' : '🔎 ⬇️ (KECIL)';
    case 'category':  return '🧺 ➔ ❓';
    case 'count':     return '👆 1️⃣2️⃣3️⃣ = ❓';
    case 'scan':      return '🔍 '+(q.display.length?q.prompt.replace('Berapa banyak ','').replace('?',''):'🎯')+' = 1️⃣2️⃣3️⃣';
    case 'memory':    return '👀 ➔ 🙈 ➔ ❓';
    case 'direction': return '🚩 ➡️ 🏁';
    case 'rotation':  return '🔄 ➔ ❓';
    case 'cipher':    return '🔑 ➔ 🔢';
    case 'sequence':  return '1️⃣ 2️⃣ ➔ ❓';
    case 'math':      return '➕ ➖ = ❓';
    case 'mirror':    return '🪞 ⬅️ ❓';
    case 'sudoku':    return '▦ 1–4 ❓';
    case 'switch':    return '⇄ 👆 ❓';
    case 'stroop':    return q.prompt.includes('WARNA') ? '🎨 ➔ ❓' : '🔤 ➔ ❓';
    default:          return '👀 ➔ ❓';
  }
}

function getSpokenInstruction(q){
  switch(q.id){
    case 'match':     return 'Ayo cari gambar yang sama persis dengan contoh di atas!';
    case 'odd':       return 'Lihat baik-baik, ayo pilih satu gambar yang berbeda sendiri!';
    case 'pattern':   return 'Ayo lihat urutannya. Gambar apa ya yang selanjutnya?';
    case 'shadow':    return 'Mana ya gambar yang cocok dengan bayangan gelap ini?';
    case 'size':      return q.prompt.includes('BESAR')
                        ? 'Ayo pilih gambar yang ukurannya paling besar!'
                        : 'Ayo pilih gambar yang ukurannya paling kecil!';
    case 'category':  return q.prompt.replace('!','').replace('Pilih gambar yang termasuk kategori','Ayo pilih gambar yang termasuk')+'!';
    case 'count':     return 'Ayo kita hitung bersama, ada berapa gambar di kotak ini?';
    case 'scan':      return 'Ayo hitung, ada berapa banyak gambar yang dicari di kotak ini?';
    case 'memory':    return 'Ayo ingat urutan gambarnya dulu. Jika sudah ingat, tekan tombol tutup gambar, lalu jawab ya!';
    case 'direction': return 'Mulai dari kotak yang ditandai, lalu ikuti arah panahnya sampai tujuan!';
    case 'rotation':  return q.prompt;
    case 'cipher':    return 'Lihat kunci gambar dan angkanya, lalu pilih kode angka yang tepat!';
    case 'sequence':  return 'Lihat urutan angkanya. Angka berapa ya yang berikutnya?';
    case 'math':      return 'Ayo hitung dan pilih hasil yang benar!';
    case 'mirror':    return 'Pilih urutan gambar yang dibalik dari kanan ke kiri!';
    case 'sudoku':    return 'Angka berapa yang tepat untuk mengisi tanda tanya?';
    case 'switch':    return q.prompt;
    case 'stroop':    return q.prompt;
    default:          return q.prompt;
  }
}

function syncPromptModeBtn(){
  const b=$('promptModeBtn');
  if(!b) return;
  const isVis=state.promptMode==='visual';
  b.textContent=isVis?'🖼️ Gambar & Suara':'Aa Teks + Suara';
  b.classList.toggle('primary',isVis);
  b.classList.toggle('outline',!isVis);
}

// === DRAWER & FULL-SCREEN FOCUS MODE ===
function openDrawer(){$('sidebar').classList.add('open');$('drawerBackdrop').classList.add('open');}
function closeDrawer(){$('sidebar').classList.remove('open');$('drawerBackdrop').classList.remove('open');}
$('menu').onclick=openDrawer;
$('closeDrawer').onclick=closeDrawer;
$('drawerBackdrop').onclick=closeDrawer;

function setFocusMode(on){
  document.body.classList.toggle('focus-mode',on);
  try{
    if(on && document.documentElement.requestFullscreen && !document.fullscreenElement){
      document.documentElement.requestFullscreen().catch(()=>{});
    }else if(!on && document.fullscreenElement && document.exitFullscreen){
      document.exitFullscreen().catch(()=>{});
    }
  }catch{}
}
$('focusBtn').onclick=()=>setFocusMode(!document.body.classList.contains('focus-mode'));
$('exitFocusBtn').onclick=()=>setFocusMode(false);
document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement && document.body.classList.contains('focus-mode')){
    document.body.classList.remove('focus-mode');
  }
});

$('toggleMoreBtn').onclick=()=>{
  const el=$('moreSettings');
  el.hidden=!el.hidden;
  $('toggleMoreBtn').classList.toggle('primary',!el.hidden);
  $('toggleMoreBtn').classList.toggle('outline',el.hidden);
};

$('promptModeBtn').onclick=()=>{
  state.promptMode=state.promptMode==='visual'?'text':'visual';
  state.promptModeManual=true;
  syncPromptModeBtn();
  render();
};

// === MULTI-USER PROFILE STORE (TAMBAH, GANTI & EDIT PROFIL) ===
const PROFILES_KEY='brainfit-profiles-v3';
const ACTIVE_KEY='brainfit-active-profile-v3';

function loadProfiles(){
  try{
    let list=JSON.parse(localStorage.getItem(PROFILES_KEY)||'[]');
    if(!Array.isArray(list)||!list.length){
      list=[
        {id:'p1',name:'Pemain 1',avatar:'🧸',age:'3',level:1,theme:'animals'},
        {id:'p2',name:'Pemain 2',avatar:'🦊',age:'5',level:1,theme:'animals'}
      ];
      try{
        const oldObs=localStorage.getItem('brainfit-obs');
        if(oldObs && !localStorage.getItem('brainfit-obs-p1')) localStorage.setItem('brainfit-obs-p1',oldObs);
        const oldHist=JSON.parse(localStorage.getItem('brainfit-history')||'[]');
        if(Array.isArray(oldHist) && oldHist.length){
          const migrated=oldHist.map(h=>h.profileId?h:({...h,profileId:'p1',profileName:'Pemain 1',profileAvatar:'🧸'}));
          localStorage.setItem('brainfit-history',JSON.stringify(migrated));
        }
      }catch{}
      localStorage.setItem(PROFILES_KEY,JSON.stringify(list));
    }
    return list;
  }catch{
    return [{id:'p1',name:'Pemain 1',avatar:'🧸',age:'3',level:1,theme:'animals'}];
  }
}

let profiles=loadProfiles();
let activeProfileId=localStorage.getItem(ACTIVE_KEY)||profiles[0].id;
if(!profiles.some(p=>p.id===activeProfileId)) activeProfileId=profiles[0].id;

function saveProfiles(){
  localStorage.setItem(PROFILES_KEY,JSON.stringify(profiles));
  localStorage.setItem(ACTIVE_KEY,activeProfileId);
}
function getActiveProfile(){return profiles.find(p=>p.id===activeProfileId)||profiles[0];}
function getNextProfile(){
  if(profiles.length<2) return null;
  const idx=profiles.findIndex(p=>p.id===activeProfileId);
  return profiles[(idx+1)%profiles.length];
}
function syncActiveProfilePrefs(){
  const p=getActiveProfile();
  if(!p) return;
  p.age=state.age;p.level=state.level;p.theme=state.theme;
  saveProfiles();renderProfileUI();
}
function autoApplyPromptModeForAge(){
  if(!state.promptModeManual){
    state.promptMode=['3','4','5'].includes(state.age)?'visual':'text';
  }
  syncPromptModeBtn();
}
function switchProfile(id, announce=false){
  const p=profiles.find(x=>x.id===id);
  if(!p) return;
  activeProfileId=p.id;
  state.age=p.age||'3';
  state.level=p.level||1;
  state.theme=p.theme||(['adult','senior'].includes(state.age)?'shapes':'animals');
  state.promptModeManual=false;
  autoApplyPromptModeForAge();
  if(['3','4','5'].includes(state.age)) state.sylAge=state.age;
  saveProfiles();
  renderProfileUI();
  syncAge();
  build();
  renderSyllabus();
  if(!$('history').hidden) renderHistory();
  if(announce){
    $('feedback').textContent='Giliran '+p.avatar+' '+p.name+' ('+AGE[p.age].name+')!';
    playCheerSound('ding');
    speakIndonesian('Sekarang giliran '+p.name+'!');
  }
}
function nextTurn(){const next=getNextProfile();if(next) switchProfile(next.id,true);}

function renderProfileUI(){
  const p=getActiveProfile();
  $('activeAvatar').textContent=p.avatar;
  $('activeName').textContent=p.name;
  $('activeAgeTag').textContent='('+AGE[p.age].name+')';
  const nextBtn=$('nextTurnBtn'),next=getNextProfile();
  if(next){
    nextBtn.hidden=false;
    nextBtn.title='Ganti giliran ke '+next.name;
    nextBtn.textContent='⇄ '+next.name;
  }else{
    nextBtn.hidden=true;
  }
  const sylNote=$('sylPlayerNote');
  if(sylNote) sylNote.textContent='Pemain aktif: '+p.avatar+' '+p.name+' · Observasi MM / BB / M tersimpan terpisah per pemain.';
}

function resetProfileForm(){
  editingProfileId=null;
  $('profileFormTitle').textContent='+ Tambah Pemain Baru';
  $('cancelEditBtn').hidden=true;
  $('saveProfileBtn').textContent='+ Tambah & Jadikan Pemain Aktif';
  $('profName').value='';
  $('profAge').value='3';
  $('profLevel').value='1';
  $('profTheme').value='animals';
  selectedAvatar='🦊';
}

function startEditProfile(id){
  const p=profiles.find(x=>x.id===id);
  if(!p) return;
  editingProfileId=p.id;
  $('profileFormTitle').textContent='✏️ Edit Profil: '+p.name;
  $('cancelEditBtn').hidden=false;
  $('saveProfileBtn').textContent='✓ Simpan Perubahan Profil';
  $('profName').value=p.name;
  $('profAge').value=p.age||'3';
  $('profLevel').value=String(p.level||1);
  $('profTheme').value=p.theme||'animals';
  selectedAvatar=p.avatar||'🧸';
  renderProfileDialog();
  $('profName').focus();
}

function renderProfileDialog(){
  const listEl=$('profileList');
  listEl.innerHTML=profiles.map(p=>{
    const isAct=p.id===activeProfileId;
    const isEd=p.id===editingProfileId;
    const obsCount=Object.keys(readObs(p.id)).length;
    const histCount=readHistory().filter(h=>h.profileId===p.id).length;
    const delBtn=profiles.length>1?'<button class="btn-danger quiet" data-del-profile="'+p.id+'" title="Hapus profil">Hapus</button>':'';
    return '<div class="profile-item '+(isAct?'active ':'')+(isEd?'editing':'')+'"><button class="profile-main" data-pick-profile="'+p.id+'"><span class="profile-ava-lg">'+p.avatar+'</span><span><b>'+esc(p.name)+(isAct?' · Aktif':'')+'</b><small>'+AGE[p.age].name+' · Lv '+(p.level||1)+' · '+histCount+' skor · '+obsCount+' silabus</small></span></button><div class="profile-btns">'+(isAct?'':'<button class="outline quiet" data-pick-profile="'+p.id+'">Pilih</button>')+'<button class="outline quiet" data-edit-profile="'+p.id+'" title="Ubah nama, avatar, usia, level, atau tema">✏️ Edit</button>'+delBtn+'</div></div>';
  }).join('');
  $('avatarPicker').innerHTML=AVATARS.map(a=>'<button type="button" class="ava-opt '+(a===selectedAvatar?'selected':'')+'" data-ava="'+a+'">'+a+'</button>').join('');
}

// === CELEBRATION, MINI-CONFETTI & BALANCED AUDIO (WEB AUDIO API) ===
let soundOn = localStorage.getItem('brainfit-sound') !== 'off';
function syncSoundBtn(){const b=$('soundBtn');if(b) b.textContent=soundOn?'🔊 ON':'🔇 OFF';}
if($('soundBtn')){
  $('soundBtn').onclick=()=>{
    soundOn=!soundOn;
    localStorage.setItem('brainfit-sound',soundOn?'on':'off');
    syncSoundBtn();
    if(soundOn) playCheerSound('ding');
    else stopSpeech();
  };
  syncSoundBtn();
}

let sharedAudioCtx = null;
function unlockAudio(){
  try{
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return null;
    if(!sharedAudioCtx) sharedAudioCtx = new AC();
    if(sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume().catch(()=>{});
    return sharedAudioCtx;
  }catch{ return null; }
}
['pointerdown','touchstart','keydown'].forEach(ev => {
  window.addEventListener(ev, unlockAudio, {once:true, passive:true});
});

async function playCheerSound(kind='win'){
  if(!soundOn) return;
  try{
    const ctx = unlockAudio();
    if(!ctx) return;
    if(ctx.state === 'suspended') await ctx.resume();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-16, ctx.currentTime);
    comp.ratio.setValueAtTime(6, ctx.currentTime);
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.65, ctx.currentTime);
    comp.connect(master); master.connect(ctx.destination);

    const notes = kind==='win'
      ? [{f:523.25,d:0.16},{f:659.25,d:0.16},{f:783.99,d:0.16},{f:1046.5,d:0.36}]
      : kind==='ding'
      ? [{f:659.25,d:0.11},{f:880.0,d:0.20}]
      : kind==='nudge'
      ? [{f:440.0,d:0.12},{f:493.88,d:0.16}]
      : [{f:523.25,d:0.16},{f:587.33,d:0.16},{f:659.25,d:0.26}];

    let cursor = ctx.currentTime + 0.03;
    notes.forEach(({f, d}) => {
      const vol = f < 500 ? 0.30 : f < 650 ? 0.34 : f < 850 ? 0.28 : 0.23;
      const osc1 = ctx.createOscillator(), osc2 = ctx.createOscillator();
      osc1.type = 'triangle'; osc1.frequency.setValueAtTime(f, cursor);
      osc2.type = 'sine'; osc2.frequency.setValueAtTime(f * 2, cursor);
      const g1 = ctx.createGain(), g2 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, cursor);
      g1.gain.linearRampToValueAtTime(vol, cursor + 0.018);
      g1.gain.exponentialRampToValueAtTime(0.0001, cursor + d + 0.12);
      g2.gain.setValueAtTime(0.0001, cursor);
      g2.gain.linearRampToValueAtTime(vol * 0.22, cursor + 0.018);
      g2.gain.exponentialRampToValueAtTime(0.0001, cursor + d + 0.09);
      osc1.connect(g1); g1.connect(comp);
      osc2.connect(g2); g2.connect(comp);
      osc1.start(cursor); osc1.stop(cursor + d + 0.14);
      osc2.start(cursor); osc2.stop(cursor + d + 0.11);
      cursor += d * 0.78;
    });
  }catch{}
}

function launchConfetti(count=50){
  const layer=document.createElement('div');
  layer.className='confetti-layer';
  const colors=['#28775d','#f59e0b','#ef4444','#3b82f6','#a855f7','#10b981','#ec4899'];
  for(let i=0;i<count;i++){
    const el=document.createElement('span');
    el.className='confetti-piece';
    el.style.left=Math.random()*100+'vw';
    el.style.background=colors[i%colors.length];
    el.style.animationDuration=(1.5+Math.random()*1.2)+'s';
    el.style.animationDelay=(Math.random()*0.25)+'s';
    el.style.transform='rotate('+(Math.random()*360)+'deg)';
    layer.appendChild(el);
  }
  document.body.appendChild(layer);
  setTimeout(()=>layer.remove(),3200);
}

function showCelebration({emoji='🎉',stars='⭐⭐⭐',title='Kamu Hebat!',msg='Misi berhasil diselesaikan!',confetti=true,sound='win',primaryBtn=null,extraBtn=null,showTurnBtn=true}){
  const dlg=$('celebrateDialog');
  if(!dlg) return;
  $('celEmoji').textContent=emoji;
  $('celStars').textContent=stars;
  $('celTitle').textContent=title;
  $('celMsg').textContent=msg;
  const actions=$('celActions');
  actions.innerHTML='';
  if(extraBtn){
    const eb=document.createElement('button');
    eb.className='outline quiet';
    eb.textContent=extraBtn.label;
    eb.onclick=()=>{dlg.close();if(extraBtn.onClick)extraBtn.onClick();};
    actions.appendChild(eb);
  }
  const nextP=showTurnBtn?getNextProfile():null;
  if(nextP){
    const tb=document.createElement('button');
    tb.className='outline quiet';
    tb.textContent='⇄ Giliran '+nextP.avatar+' '+nextP.name;
    tb.onclick=()=>{dlg.close();switchProfile(nextP.id,true);};
    actions.appendChild(tb);
  }
  const cb=document.createElement('button');
  cb.className='primary';
  cb.textContent=primaryBtn?primaryBtn.label:'Tutup';
  cb.onclick=()=>{dlg.close();if(primaryBtn&&primaryBtn.onClick)primaryBtn.onClick();};
  actions.appendChild(cb);
  if(confetti) launchConfetti();
  playCheerSound(sound);
  if(dlg.open) dlg.close();
  dlg.showModal();
}

function advanceStudioNext(){
  if(state.page < state.sheets.length - 1){
    state.page++;state.qIndex=0;state.checked=false;$('feedback').textContent='';render(true);return;
  }
  if(state.level < 5){
    state.level++;state.mode='interactive';
    syncActiveProfilePrefs();settingsNotes();build(true);
    $('feedback').textContent='Selamat naik ke Level '+state.level+' ('+levelNames[state.level-1]+')!';
    return;
  }
  state.mode='interactive';build(true);
  $('feedback').textContent='Level 5 (Mahir) — kombinasi soal baru siap dikerjakan!';
}

function advanceCanvasNext(){
  const sel=$('canvasMode');
  sel.selectedIndex=(sel.selectedIndex + 1) % sel.options.length;
  renderCanvasTemplate(true);
}

function launchSyllabusCode(code){
  const s=SYLLABUS.find(x=>x.code===code);
  if(!s) return;
  if(s.launch.type==='canvas'){
    $('canvasMode').value=s.launch.mode;switchView('canvas');renderCanvasTemplate(true);
  }else{
    state.age=s.launch.age;state.activity=s.launch.activity;state.theme=s.launch.theme;state.level=s.launch.level;state.mode='interactive';
    autoApplyPromptModeForAge();
    syncAge();build(true);switchView('studio');
  }
}

// === SILABUS 3-5 TAHUN (30 SESI) ===
const SYLLABUS=[
  {code:'BG3-01',age:'3',wk:'M1 · S1',lvl:'L1: Intro',title:'Tebalkan Garis ke Rumah Hewan',skill:'Fine motor, Hand-eye',launch:{type:'canvas',mode:'trace'}},
  {code:'BG3-02',age:'3',wk:'M1 · S2',lvl:'L1: Intro',title:'Cocokkan Warna & Bentuk Buah',skill:'Visual discrimination',launch:{type:'studio',age:'3',activity:'match',theme:'fruit',level:1}},
  {code:'BG3-03',age:'3',wk:'M2 · S3',lvl:'L2: Explore',title:'Hubungkan Pasangan Kendaraan',skill:'Visual perception, Hand-eye',launch:{type:'studio',age:'3',activity:'match',theme:'transport',level:2}},
  {code:'BG3-04',age:'3',wk:'M2 · S4',lvl:'L2: Explore',title:'Temukan Hewan Laut yang Sama',skill:'Discrimination, Attention',launch:{type:'studio',age:'3',activity:'match',theme:'sea',level:2}},
  {code:'BG3-05',age:'3',wk:'M3 · S5',lvl:'L3: Develop',title:'Cari Gambar yang Berbeda',skill:'Discrimination, Logic',launch:{type:'studio',age:'3',activity:'odd',theme:'nature',level:3}},
  {code:'BG3-06',age:'3',wk:'M3 · S6',lvl:'L3: Develop',title:'Besar atau Kecil? Ayo Bandingkan!',skill:'Visual-spatial awareness',launch:{type:'studio',age:'3',activity:'size',theme:'daily',level:3}},
  {code:'BG3-07',age:'3',wk:'M4 · S7',lvl:'L4: Challenge',title:'Jalur Roket ke Planet (Labirin 4×4)',skill:'Hand-eye, Spatial',launch:{type:'canvas',mode:'maze4'}},
  {code:'BG3-08',age:'3',wk:'M4 · S8',lvl:'L4: Challenge',title:'Kelompokkan Buah dan Hewan',skill:'Logical thinking, Attention',launch:{type:'studio',age:'3',activity:'category',theme:'fruit',level:4}},
  {code:'BG3-09',age:'3',wk:'M5 · S9',lvl:'L5: Mastery',title:'Pola Awal & Koordinasi Tangan',skill:'Bilateral, Pattern',launch:{type:'studio',age:'3',activity:'pattern',theme:'animals',level:5}},
  {code:'BG3-10',age:'3',wk:'M5 · S10',lvl:'L5: Mastery',title:'Labirin Lebar 5×5: Kelinci ke Rumah',skill:'Problem solving, Hand-eye',launch:{type:'canvas',mode:'maze5'}},
  {code:'BG4-01',age:'4',wk:'M1 · S1',lvl:'L1: Intro',title:'Lanjutkan Pola AB, AAB, ABC',skill:'Pattern recognition',launch:{type:'studio',age:'4',activity:'pattern',theme:'fruit',level:1}},
  {code:'BG4-02',age:'4',wk:'M1 · S2',lvl:'L1: Intro',title:'Cocokkan Gambar & Bayangan',skill:'Visual perception',launch:{type:'studio',age:'4',activity:'shadow',theme:'animals',level:1}},
  {code:'BG4-03',age:'4',wk:'M2 · S3',lvl:'L2: Explore',title:'Temukan & Hitung Objek di Laut',skill:'Scanning, Attention',launch:{type:'studio',age:'4',activity:'scan',theme:'sea',level:2}},
  {code:'BG4-04',age:'4',wk:'M2 · S4',lvl:'L2: Explore',title:'Ikuti Arah Panah',skill:'Visual-spatial, Executive',launch:{type:'studio',age:'4',activity:'direction',theme:'transport',level:2}},
  {code:'BG4-05',age:'4',wk:'M3 · S5',lvl:'L3: Develop',title:'Tebalkan Pola Dua Tangan (Cermin)',skill:'Bilateral, Fine motor',launch:{type:'canvas',mode:'bilateral'}},
  {code:'BG4-06',age:'4',wk:'M3 · S6',lvl:'L3: Develop',title:'Bandingkan Ukuran Kecil ke Besar',skill:'Sequential thinking',launch:{type:'studio',age:'4',activity:'size',theme:'nature',level:3}},
  {code:'BG4-07',age:'4',wk:'M4 · S7',lvl:'L4: Challenge',title:'Objek Berbeda di Luar Angkasa',skill:'Discrimination, Attention',launch:{type:'studio',age:'4',activity:'odd',theme:'space',level:4}},
  {code:'BG4-08',age:'4',wk:'M4 · S8',lvl:'L4: Challenge',title:'Hubungkan Titik 1–10 (Rumah)',skill:'Fine motor, Sequential',launch:{type:'canvas',mode:'dots'}},
  {code:'BG4-09',age:'4',wk:'M5 · S9',lvl:'L5: Mastery',title:'Labirin Taman Bunga (7×7)',skill:'Problem solving, Spatial',launch:{type:'canvas',mode:'maze7'}},
  {code:'BG4-10',age:'4',wk:'M5 · S10',lvl:'L5: Mastery',title:'Ingat & Cocokkan Urutan Gambar',skill:'Visual & Working memory',launch:{type:'studio',age:'4',activity:'memory',theme:'fruit',level:5}},
  {code:'BG5-01',age:'5',wk:'M1 · S1',lvl:'L1: Intro',title:'Pola Angka 8 Tidur (Lazy 8)',skill:'Bilateral, Hand-eye',launch:{type:'canvas',mode:'lazy8'}},
  {code:'BG5-02',age:'5',wk:'M1 · S2',lvl:'L1: Intro',title:'Lengkapi Gambar Simetris (Grid)',skill:'Visual-spatial, Fine motor',launch:{type:'canvas',mode:'symmetry'}},
  {code:'BG5-03',age:'5',wk:'M2 · S3',lvl:'L2: Explore',title:'Cermin Pola Kanan ke Kiri',skill:'Visual-spatial, Attention',launch:{type:'studio',age:'5',activity:'mirror',theme:'shapes',level:2}},
  {code:'BG5-04',age:'5',wk:'M2 · S4',lvl:'L2: Explore',title:'Urutan Angka Progresif',skill:'Sequential & Logical',launch:{type:'studio',age:'5',activity:'sequence',theme:'animals',level:2}},
  {code:'BG5-05',age:'5',wk:'M3 · S5',lvl:'L3: Develop',title:'Sudoku Mini 4×4',skill:'Logic, Problem solving',launch:{type:'studio',age:'5',activity:'sudoku',theme:'sea',level:3}},
  {code:'BG5-06',age:'5',wk:'M3 · S6',lvl:'L3: Develop',title:'Ikuti Kombinasi Arah',skill:'Working memory, Spatial',launch:{type:'studio',age:'5',activity:'direction',theme:'space',level:3}},
  {code:'BG5-07',age:'5',wk:'M4 · S7',lvl:'L4: Challenge',title:'Kode Rahasia Angka & Simbol',skill:'Processing speed',launch:{type:'studio',age:'5',activity:'cipher',theme:'space',level:4}},
  {code:'BG5-08',age:'5',wk:'M4 · S8',lvl:'L4: Challenge',title:'Kelompokkan Kategori Benda',skill:'Cognitive flexibility',launch:{type:'studio',age:'5',activity:'category',theme:'nature',level:4}},
  {code:'BG5-09',age:'5',wk:'M5 · S9',lvl:'L5: Mastery',title:'Rotasi Arah 90° & 180°',skill:'Mental rotation, Spatial',launch:{type:'studio',age:'5',activity:'rotation',theme:'shapes',level:5}},
  {code:'BG5-10',age:'5',wk:'M5 · S10',lvl:'L5: Mastery',title:'Labirin Bertingkat (9×9)',skill:'Executive function',launch:{type:'canvas',mode:'maze9'}}
];

// === WORKSHEET STUDIO ===
function syncAge(){
  $('ageSelect').value=state.age;
  let available=ACTIVITIES.filter(a=>a.ages.includes(state.age));
  if(state.activity!=='mix'&&!available.some(a=>a.id===state.activity))state.activity='mix';
  $('activity').innerHTML='<option value="mix">🎲 Campuran latihan</option>'+available.map(a=>'<option value="'+a.id+'">'+a.name+'</option>').join('');
  $('activity').value=state.activity;
  $('theme').value=state.theme;
  settingsNotes();
}

function settingsNotes(){
  let a=ACTIVITIES.find(a=>a.id===$('activity').value);
  $('activityDesc').textContent=a?a.desc:'Variasi beberapa keterampilan dalam satu lembar.';
  $('levels').innerHTML='<span class="lbl">Lv</span>'+levelNames.map((name,i)=>'<button class="level '+(state.level===i+1?'selected':'')+'" data-level="'+(i+1)+'" title="Level '+(i+1)+': '+name+'">'+(i+1)+'</button>').join('');
}

function build(autoSpeak=false){
  state.activity=$('activity').value;
  state.theme=$('theme').value;
  state.pages=Number($('pages').value);
  state.ink=$('ink').value;
  state.page=0;state.qIndex=0;state.answers={};state.mem={};state.checked=false;state.pageCelebrated={};
  state.sheets=generate(state);
  $('feedback').textContent='';
  render(autoSpeak);
}

function resetCurrentPage(){
  const prefix=state.page+'-';
  Object.keys(state.answers).forEach(k=>{if(k.startsWith(prefix))delete state.answers[k];});
  Object.keys(state.mem).forEach(k=>{if(k.startsWith(prefix))delete state.mem[k];});
  delete state.pageCelebrated[state.page];
  state.qIndex=0;
  state.checked=false;
  $('feedback').textContent='Halaman '+(state.page+1)+' siap diulangi dari Soal 1!';
  render(true);
}

function title(){return state.activity==='mix'?'Campuran Latihan':ACTIVITIES.find(a=>a.id===state.activity).name;}

// Render option buttons helper (used by both Single-Question & Grid/Print views)
function renderQuestionInner(q,p,i,interactive,isVisualOnly){
  const key=p+'-'+i,selected=state.answers[key],memory=q.kind==='memory',hidden=interactive&&memory&&state.mem[key]===true,locked=interactive&&memory&&!hidden;
  const grid=q.grid?'<div class="qgrid '+q.kind+'" style="grid-template-columns:repeat('+q.size+',1fr)">'+q.grid.map((v,j)=>'<span class="cell '+(j===q.start?'start':'')+' '+(v==='?'?'blank':'')+'">'+esc(v)+'</span>').join('')+'</div>':'';
  let display='';
  if(q.display.length){
    if(q.kind==='stroop') display='<div class="symbols stroop"><span style="color:'+q.stroopColor+'">'+esc(q.display[0])+'</span></div>';
    else if(q.kind==='size') display='';
    else display='<div class="symbols '+q.kind+(hidden?' hidden-memory':'')+'">'+(hidden?'🙈 Gambar ditutup':q.display.map(v=>'<span>'+esc(v)+'</span>').join(''))+'</div>';
  }
  const memoryButton=interactive&&memory?'<button class="memory-action" data-memory="'+key+'">'+(hidden?'👀 Lihat kembali':'🙈 Sudah ingat — tutup gambar')+'</button>':'';
  const sizePx=interactive&&state.playLayout==='single'?{'Sangat Kecil':20,'Kecil':28,'Sedang':42,'Besar':58}:{'Sangat Kecil':16,'Kecil':22,'Sedang':30,'Besar':40};
  const options=q.options.map((v,j)=>{
    let cl='option '+(q.kind==='mirror'||q.kind==='stroop'?'long ':'')+(q.kind==='size'?'size-opt '+(isVisualOnly?'visual-only ':''):'');
    let labelHTML=q.kind==='size'?'<span style="font-size:'+(sizePx[v]||28)+'px;line-height:1.1">'+esc(q.sizeIcon)+'</span><small>'+esc(v)+'</small>':esc(v);
    if(interactive){
      if(selected===v) cl+= (v===q.answer?' correct':' wrong');
      else if(state.checked&&p===state.page&&v===q.answer) cl+=' correct';
      return '<button class="'+cl+'" data-question="'+key+'" data-option="'+j+'" '+(locked?'disabled':'')+' aria-pressed="'+(selected===v)+'">'+labelHTML+'</button>';
    }
    return '<span class="'+cl+' print-option">'+labelHTML+'</span>';
  }).join('');
  return {grid,display,memoryButton,options,selected};
}

// === SINGLE-QUESTION PLAY STAGE (1 HALAMAN = 1 SOAL FOKUS) ===
function renderSingleQuestionStage(p){
  const list=state.sheets[p]||[];
  if(!list.length) return '';
  if(state.qIndex>=list.length) state.qIndex=0;
  const i=state.qIndex,q=list[i],key=p+'-'+i;
  const isVis=state.promptMode==='visual';
  const {grid,display,memoryButton,options,selected}=renderQuestionInner(q,p,i,true,isVis);
  const hasAns=selected!==undefined;
  const isRight=hasAns&&selected===q.answer;
  const isWrong=hasAns&&selected!==q.answer;
  const cardCls='single-card'+(isRight?' q-done':isWrong?' q-try':'');

  // Visual progress dots
  const dotsHTML=list.map((item,idx)=>{
    const ans=state.answers[p+'-'+idx];
    const st=ans===undefined?'':(ans===item.answer?'done':'try');
    const lbl=st==='done'?'⭐':(idx+1);
    return '<button class="q-dot '+(idx===i?'current ':'')+st+'" data-jump-q="'+idx+'" title="Soal '+(idx+1)+'">'+lbl+'</button>';
  }).join('');

  // Prompt area: Visual + Voice for 3-5 yo (non-readers), or Text + Voice
  const promptHTML=isVis
    ?'<div class="prompt-header"><span class="visual-cue-pill" title="'+esc(q.prompt)+'">'+getVisualCue(q)+'</span><button id="speakQBtn" class="speak-btn" data-speak-q="'+key+'">🔊 Dengar Soal</button></div>'
    :'<div class="prompt-header"><p class="single-prompt-text">'+esc(q.prompt)+'</p><button id="speakQBtn" class="speak-btn" data-speak-q="'+key+'">🔊</button></div>';

  // Encouraging instant feedback banner
  const cheerHTML=isRight
    ?'<div class="q-cheer ok">'+CHEER_OK[(p*7+i)%CHEER_OK.length]+'</div>'
    :isWrong
    ?'<div class="q-cheer try">'+CHEER_TRY[(p*3+i)%CHEER_TRY.length]+'</div>'
    :'';

  const isLastQ=(i===list.length-1);
  const nextBtnHTML=isRight
    ?(isLastQ
      ?'<button class="primary next-big-btn" data-finish-page="1">🎉 Selesai &amp; Rayakan!</button>'
      :'<button class="primary next-big-btn" data-next-q="1">Lanjut Soal '+(i+2)+' ➡️</button>')
    :'<button class="outline quiet" data-next-q="1" '+(isLastQ?'disabled':'')+'>Berikutnya ›</button>';

  const clearBtn=hasAns?'<button class="outline quiet" data-clear-q="'+key+'">↺ Ulangi Soal Ini</button>':'<span></span>';

  return '<div class="single-stage">'
    +'<div class="q-progress-bar"><div class="q-dots">'+dotsHTML+'</div><span class="q-step-label">Soal '+(i+1)+' dari '+list.length+'</span></div>'
    +'<article class="'+cardCls+'">'
      +promptHTML+grid+display+memoryButton
      +'<div class="options">'+options+'</div>'
      +cheerHTML
      +'<div class="single-nav-row">'
        +'<button class="outline quiet" data-prev-q="1" '+(i===0?'disabled':'')+'>‹ Sebelumnya</button>'
        +clearBtn
        +nextBtnHTML
      +'</div>'
    +'</article>'
  +'</div>';
}

// === MULTI-QUESTION GRID (UNTUK CETAK A4 & MODE SEMUA SOAL) ===
function questionCardGrid(q,p,i,interactive){
  const key=p+'-'+i,isVis=interactive&&state.promptMode==='visual';
  const {grid,display,memoryButton,options,selected}=renderQuestionInner(q,p,i,interactive,isVis);
  const hasAns=interactive&&selected!==undefined;
  const isRight=hasAns&&selected===q.answer;
  const isWrong=hasAns&&selected!==q.answer;
  const cardCls='question'+(isRight?' q-done':isWrong?' q-try':'');
  const clearBtn=hasAns?'<button class="qclear" data-clear-q="'+key+'">× Batal</button>':'';
  const speakMini=interactive?'<button class="qclear" data-speak-q="'+key+'" title="Dengar instruksi">🔊</button>':'';
  const headText=isVis?getVisualCue(q):esc(q.prompt);
  const cheerHTML=isRight
    ?'<div class="q-cheer ok">'+CHEER_OK[(p*7+i)%CHEER_OK.length]+'</div>'
    :isWrong
    ?'<div class="q-cheer try">'+CHEER_TRY[(p*3+i)%CHEER_TRY.length]+'</div>'
    :'';
  return '<article class="'+cardCls+'"><div class="qhead"><p class="qprompt"><span class="qnum">'+(i+1)+'</span><span>'+headText+'</span></p><div style="display:flex;gap:4px">'+speakMini+clearBtn+'</div></div>'+grid+display+memoryButton+'<div class="options">'+options+'</div>'+cheerHTML+'</article>';
}

function paper(p,interactive=false){
  let list=state.sheets[p];
  const prof=getActiveProfile();
  return '<div class="paper-brand">✳ BrainFit Studio <span>'+esc(AGE[state.age].name)+' • LEVEL '+state.level+'</span></div><h3>'+esc(title())+'</h3><p class="paper-instruction">'+(interactive?'Pilih jawaban yang benar — setiap jawaban langsung mendapat apresiasi!':'Lingkari jawaban yang benar. Untuk soal memori, tutup gambar sebelum menjawab.')+'</p><div class="name-line"><span>Peserta: '+esc(prof.avatar+' '+prof.name)+'</span><span>Tanggal: '+new Date().toLocaleDateString('id-ID')+'</span></div><div class="questions">'+list.map((q,i)=>questionCardGrid(q,p,i,interactive)).join('')+'</div><div class="paper-foot"><span>BrainFit Studio v3.2 · Kids to Adults</span><span>'+(p+1)+' / '+state.sheets.length+'</span></div>';
}

function render(autoSpeak=false){
  let interactive=state.mode==='interactive';
  const prof=getActiveProfile();
  const list=state.sheets[state.page]||[];
  const correctNow=list.filter((q,i)=>state.answers[state.page+'-'+i]===q.answer).length;
  $('previewTitle').textContent=title();
  $('summary').textContent=prof.avatar+' '+prof.name+' · '+AGE[state.age].name+' · Lv '+state.level+' ('+levelNames[state.level-1]+')'+(interactive?' · ⭐ '+correctNow+'/'+list.length:'');
  $('pageNum').textContent=(state.page+1)+' / '+state.sheets.length;
  $('prev').disabled=state.page===0;
  $('next').disabled=state.page===state.sheets.length-1;
  $('modePreview').classList.toggle('selected',!interactive);
  $('modeInteractive').classList.toggle('selected',interactive);
  $('check').hidden=!interactive || state.playLayout==='single';
  $('resetPage').hidden=!interactive;
  $('newSet').hidden=!interactive;
  $('print').hidden=interactive;

  const paperEl=$('paper');
  if(interactive && state.playLayout==='single'){
    paperEl.className='single-host '+state.ink+' '+state.age;
    paperEl.innerHTML=renderSingleQuestionStage(state.page);
    if(autoSpeak && hasUserInteracted && state.promptMode==='visual' && list[state.qIndex]){
      speakIndonesian(getSpokenInstruction(list[state.qIndex]),$('speakQBtn'));
    }
  }else{
    paperEl.className='paper '+(interactive?'':'print-mode ')+state.ink+' '+state.age;
    paperEl.innerHTML=paper(state.page,interactive);
  }
}

function triggerPageCompletionCelebration(){
  const list=state.sheets[state.page];
  const score=list.filter((q,i)=>state.answers[state.page+'-'+i]===q.answer).length;
  if(!state.pageCelebrated[state.page]){
    saveHistory(score,list.length);
    state.pageCelebrated[state.page]=true;
  }
  state.checked=true;
  const p=getActiveProfile(),ratio=score/list.length;
  const nextLabel = state.page < state.sheets.length - 1
    ? 'Lanjut Hal '+(state.page+2)+' ›'
    : state.level < 5
    ? 'Lanjut Level '+(state.level+1)+' ›'
    : '⟳ Soal Baru (Lv 5)';
  if(score===list.length){
    speakIndonesian('Wah, '+p.name+' hebat sekali! Semua soal berhasil diselesaikan!');
    showCelebration({
      emoji:'🏆',stars:'⭐⭐⭐',
      title:'Wah, '+p.name+', Hebat Sekali!',
      msg:'Semua '+list.length+' soal di sesi ini berhasil dijawab dengan benar!',
      confetti:true,sound:'win',
      extraBtn:{label:'Tutup',onClick:null},
      primaryBtn:{label:nextLabel,onClick:advanceStudioNext}
    });
  }else if(ratio>=0.6){
    speakIndonesian('Keren '+p.name+'! Kamu berhasil!');
    showCelebration({
      emoji:'🌟',stars:'⭐⭐',
      title:'Keren, '+p.name+', Kamu Berhasil!',
      msg:'Kamu menjawab '+score+' dari '+list.length+' soal dengan benar.',
      confetti:true,sound:'win',
      extraBtn:{label:'↺ Coba Lagi',onClick:resetCurrentPage},
      primaryBtn:{label:nextLabel,onClick:advanceStudioNext}
    });
  }else{
    speakIndonesian('Semangat '+p.name+'! Bagus sekali sudah mencoba. Ayo kita coba lagi!');
    showCelebration({
      emoji:'💪',stars:'⭐',
      title:'Semangat, '+p.name+'!',
      msg:'Bagus sudah mencoba! Yuk kita ulangi pelan-pelan bersama, pasti bisa!',
      confetti:false,sound:'try',
      extraBtn:{label:'Tutup',onClick:null},
      primaryBtn:{label:'↺ Mulai Ulang',onClick:resetCurrentPage}
    });
  }
}

function switchView(view){
  stopSpeech();
  document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!==view);
  document.querySelectorAll('.nav,.qtab').forEach(v=>v.classList.toggle('active',v.dataset.view===view));
  closeDrawer();
  if(view==='history')renderHistory();
  if(view==='library')renderLibrary();
  if(view==='syllabus')renderSyllabus();
  if(view==='canvas')initCanvasView();
  window.scrollTo(0,0);
}

// === SILABUS & OBSERVASI PER PROFIL ===
function readObs(pid=activeProfileId){try{return JSON.parse(localStorage.getItem('brainfit-obs-'+pid)||'{}')}catch{return {}}}
function saveObs(code,val){
  const pid=activeProfileId,obs=readObs(pid),wasSame=obs[code]===val;
  if(!val||wasSame) delete obs[code];
  else obs[code]=val;
  localStorage.setItem('brainfit-obs-'+pid,JSON.stringify(obs));
  renderSyllabus();
  if(val==='M'&&!wasSame){
    const idx=SYLLABUS.findIndex(x=>x.code===code),s=SYLLABUS[idx];
    const nextS=idx>=0&&idx<SYLLABUS.length-1?SYLLABUS[idx+1]:null;
    const p=getActiveProfile();
    speakIndonesian('Luar biasa '+p.name+'! Misi selesai secara mandiri!');
    showCelebration({
      emoji:'🌟',stars:'⭐⭐⭐',
      title:'Misi Sesi '+code+' Mandiri!',
      msg:'Luar biasa, '+p.name+'! Sesi "'+(s?s.title:code)+'" telah diselesaikan secara mandiri.',
      confetti:true,sound:'win',
      extraBtn:{label:'Tutup',onClick:null},
      primaryBtn:nextS?{label:'▶ Lanjut Sesi '+nextS.code,onClick:()=>launchSyllabusCode(nextS.code)}:{label:'Selesai 🎉',onClick:null}
    });
  }
}

function renderSyllabus(){
  const obs=readObs(activeProfileId);
  document.querySelectorAll('.syl-tab').forEach(b=>b.classList.toggle('active',b.dataset.syl===state.sylAge));
  const list=SYLLABUS.filter(s=>s.age===state.sylAge);
  $('syllabusList').innerHTML=list.map(s=>{
    const cur=obs[s.code]||'';
    const clearObsBtn=cur?'<button class="obs-clear" data-obs-clear="'+s.code+'" title="Hapus status">×</button>':'';
    return '<article class="syl-card"><div><div class="syl-badges"><span class="syl-badge">'+esc(s.code)+'</span><span class="syl-badge">'+esc(s.wk)+'</span><span class="syl-badge">'+esc(s.lvl)+'</span></div><h3>'+esc(s.title)+'</h3><p>'+esc(s.skill)+'</p></div><div class="syl-actions"><div class="obs-group" role="group">'+['MM','BB','M'].map(v=>'<button class="obs-btn '+v+(cur===v?' active':'')+'" data-obs-code="'+s.code+'" data-obs-val="'+v+'">'+v+'</button>').join('')+clearObsBtn+'</div><button class="primary quiet" data-syl-launch="'+s.code+'">▶ Buka</button></div></article>';
  }).join('');
}

let wuInterval=null,wuSec=120;
function formatWu(sec){return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}
$('warmupBtn').onclick=()=>{
  if(wuInterval){clearInterval(wuInterval);wuInterval=null;$('warmupBtn').textContent='▶ Lanjut';return;}
  if(wuSec<=0)wuSec=120;
  $('warmupBtn').textContent='⏸ Jeda';
  wuInterval=setInterval(()=>{
    wuSec--;
    $('warmupClock').textContent=formatWu(wuSec);
    if(wuSec<=0){clearInterval(wuInterval);wuInterval=null;$('warmupClock').textContent='Selesai!';$('warmupBtn').textContent='⟳ Ulang';playCheerSound('win');speakIndonesian('Pemanasan selesai! Ayo kita mulai bermain!');}
  },1000);
};
$('warmupResetBtn').onclick=()=>{if(wuInterval){clearInterval(wuInterval);wuInterval=null;}wuSec=120;$('warmupClock').textContent='02:00';$('warmupBtn').textContent='▶ Mulai';};
$('resetObsBtn').onclick=()=>{
  const p=getActiveProfile();
  if(!confirm('Kosongkan catatan observasi Usia '+state.sylAge+' Th untuk '+p.name+'?'))return;
  const obs=readObs(p.id);
  SYLLABUS.filter(s=>s.age===state.sylAge).forEach(s=>delete obs[s.code]);
  localStorage.setItem('brainfit-obs-'+p.id,JSON.stringify(obs));
  renderSyllabus();
};
$('printObsBtn').onclick=()=>{
  const p=getActiveProfile(),obs=readObs(p.id);
  const list=SYLLABUS.filter(s=>s.age===state.sylAge);
  const rows=list.map(s=>'<tr><td><b>'+s.code+'</b></td><td>'+esc(s.wk)+'</td><td>'+esc(s.title)+'</td><td>'+esc(s.skill)+'</td><td><b>'+(obs[s.code]||'—')+'</b></td></tr>').join('');
  $('printRoot').innerHTML='<section class="paper"><div class="paper-brand">✳ BrainFit Studio v3.2 <span>SILABUS USIA '+state.sylAge+' TAHUN</span></div><h3>Laporan Observasi Perkembangan (MM / BB / M)</h3><div class="name-line"><span>Nama Anak: '+esc(p.avatar+' '+p.name)+'</span><span>Tanggal: '+new Date().toLocaleDateString('id-ID')+'</span></div><table class="obs-table"><thead><tr><th>Kode</th><th>Sesi</th><th>Aktivitas</th><th>Kemampuan</th><th>Status</th></tr></thead><tbody>'+rows+'</tbody></table><p class="paper-instruction" style="margin-top:12px"><b>Keterangan:</b> MM = Mulai Mengenal · BB = Berkembang dengan Bantuan · M = Mandiri. Catatan ini bersifat observasi edukatif, bukan asesmen diagnosis klinis.</p></section>';
  window.print();
};

// === KANVAS MOTORIK, BILATERAL, LABIRIN & SIMETRI ===
let canvasInited=false,drawColor='#28775d',currentMaze=null,symUser=new Set();
let strokes=[],activeStroke=null;

const CANVAS_DESC={
  trace:'Tebalkan 4 jalur (lurus, lengkung, zigzag, gelombang) dari kiri ke kanan.',
  bilateral:'Gunakan tangan kiri & kanan bersamaan mengikuti pola cermin dari titik tengah.',
  lazy8:'Ikuti jalur angka 8 tidur (Lazy 8) mulai dari titik merah di tengah.',
  maze4:'Labirin lebar 4×4: tarik garis dari Roket ke Planet.',
  maze5:'Labirin 5×5: bantu Kelinci pulang ke Rumah.',
  maze7:'Labirin 7×7: bantu Beruang menemukan Bunga.',
  maze9:'Labirin bertingkat 9×9: bantu Kucing menuju Bintang.',
  dots:'Hubungkan titik dari angka 1 sampai 10 secara berurutan.',
  symmetry:'Ketuk kotak kanan agar simetris dengan contoh kiri!'
};

function syncUndoBtn(){const btn=$('undoCanvasBtn');if(btn) btn.disabled=strokes.length===0;}

function drawMazeCanvas(ctx,W,H,n,startEmoji,endEmoji){
  if(!currentMaze||currentMaze.n!==n) currentMaze=generateMaze(n);
  const {walls}=currentMaze;
  const cell=Math.min((W-60)/n,(H-40)/n),ox=(W-cell*n)/2,oy=(H-cell*n)/2;
  ctx.fillStyle='#f8fbf9';ctx.fillRect(ox,oy,cell*n,cell*n);
  ctx.strokeStyle='#244d46';ctx.lineWidth=Math.max(3,cell/14);
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){
    const x1=ox+c*cell,y1=oy+r*cell,x2=x1+cell,y2=y1+cell;
    const [wN,wE,wS,wW]=walls[r][c];
    ctx.beginPath();
    if(wN&&!(r===0&&c===0)){ctx.moveTo(x1,y1);ctx.lineTo(x2,y1);}
    if(wE){ctx.moveTo(x2,y1);ctx.lineTo(x2,y2);}
    if(wS&&!(r===n-1&&c===n-1)){ctx.moveTo(x1,y2);ctx.lineTo(x2,y2);}
    if(wW){ctx.moveTo(x1,y1);ctx.lineTo(x1,y2);}
    ctx.stroke();
  }
  ctx.font=Math.floor(cell*0.56)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(startEmoji,ox+cell/2,oy+cell/2);
  ctx.fillText(endEmoji,ox+(n-0.5)*cell,oy+(n-0.5)*cell);
}

function replayStrokes(ctx){
  ctx.setLineDash([]);ctx.lineWidth=8;ctx.lineCap='round';ctx.lineJoin='round';
  strokes.forEach(st=>{
    if(!st.pts.length)return;
    ctx.strokeStyle=st.color;ctx.beginPath();ctx.moveTo(st.pts[0][0],st.pts[0][1]);
    for(let i=1;i<st.pts.length;i++) ctx.lineTo(st.pts[i][0],st.pts[i][1]);
    if(st.pts.length===1) ctx.lineTo(st.pts[0][0]+0.1,st.pts[0][1]+0.1);
    ctx.stroke();
  });
}

function renderCanvasTemplate(regenerateMaze=false){
  const mode=$('canvasMode').value;
  $('canvasDesc').textContent=CANVAS_DESC[mode]||'';
  if(mode==='symmetry'){
    $('canvasHost').hidden=true;$('drawToolbar').hidden=true;$('symHost').hidden=false;
    if(regenerateMaze) symUser.clear();
    renderSymmetryBoard();return;
  }
  $('canvasHost').hidden=false;$('drawToolbar').hidden=false;$('symHost').hidden=true;
  if(regenerateMaze){currentMaze=null;strokes=[];}
  const cv=$('drawCanvas'),ctx=cv.getContext('2d'),W=cv.width,H=cv.height;
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);ctx.setLineDash([]);
  if(mode==='trace'){
    const ys=[85,220,360,495],L=['🐱','🐰','🐻','🐟'],R=['🏠','🌸','🌳','🐳'];
    ctx.font='44px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.strokeStyle='#94a3b8';ctx.lineWidth=5;ctx.setLineDash([16,12]);
    ys.forEach((y,i)=>{
      ctx.fillText(L[i],75,y);ctx.fillText(R[i],W-75,y);ctx.beginPath();
      for(let x=145;x<=W-145;x+=6){
        const t=(x-145)/(W-290);
        const dy=i===0?0:i===1?-Math.sin(t*Math.PI*2)*40:i===2?((Math.floor(t*8)%2)?-34:34):Math.sin(t*Math.PI*4)*32;
        if(x===145)ctx.moveTo(x,y+dy);else ctx.lineTo(x,y+dy);
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);
  }else if(mode==='bilateral'||mode==='lazy8'){
    ctx.strokeStyle='#cbd5e1';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W/2,20);ctx.lineTo(W/2,H-20);ctx.stroke();
    ctx.strokeStyle='#69b8a4';ctx.lineWidth=6;ctx.setLineDash([14,10]);
    if(mode==='lazy8'){
      ctx.beginPath();
      for(let k=0;k<=120;k++){const t=k/120*Math.PI*2;const x=W/2+410*Math.sin(t),y=H/2+170*Math.sin(2*t);if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
      ctx.stroke();
    }else{
      [175,405].forEach(cy=>[-1,1].forEach(side=>{
        ctx.beginPath();
        for(let k=0;k<=40;k++){const t=k/40;const x=W/2+side*(35+t*430),y=cy-Math.sin(t*Math.PI*2)*72;if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
        ctx.stroke();
      }));
    }
    ctx.setLineDash([]);ctx.fillStyle='#dc2626';ctx.beginPath();ctx.arc(W/2,H/2,13,0,Math.PI*2);ctx.fill();
  }else if(mode==='dots'){
    const pts=[[320,495],[320,260],[230,260],[530,75],[830,260],[740,260],[740,495],[610,495],[610,355],[450,355]];
    ctx.fillStyle='#244d46';ctx.font='bold 26px sans-serif';
    pts.forEach(([x,y],i)=>{ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();ctx.fillText(String(i+1),x+18,y-10);});
  }else if(mode.startsWith('maze')){
    const cfg={maze4:[4,'🚀','🪐'],maze5:[5,'🐰','🏠'],maze7:[7,'🐻','🌸'],maze9:[9,'🐱','⭐']}[mode];
    drawMazeCanvas(ctx,W,H,cfg[0],cfg[1],cfg[2]);
  }
  replayStrokes(ctx);syncUndoBtn();
}

function renderSymmetryBoard(){
  const leftPat=['0-2','1-1','1-2','2-0','2-1','2-2','3-1','3-2','4-2'];
  const target=leftPat.map(k=>{const[r,c]=k.split('-').map(Number);return r+'-'+(2-c);});
  let lHTML='<div class="sym-grid" style="grid-template-columns:repeat(3,52px)">';
  let rHTML='<div class="sym-grid" style="grid-template-columns:repeat(3,52px)">';
  for(let r=0;r<5;r++)for(let c=0;c<3;c++){
    const k=r+'-'+c;
    lHTML+='<div class="sym-cell '+(leftPat.includes(k)?'filled':'')+'"></div>';
    rHTML+='<button class="sym-cell '+(symUser.has(k)?'user-filled':'')+'" data-sym="'+k+'"></button>';
  }
  lHTML+='</div>';rHTML+='</div>';
  const ok=symUser.size===target.length&&target.every(k=>symUser.has(k));
  $('symHost').innerHTML='<div class="sym-wrap"><div><p style="text-align:center;font-weight:700;margin:0 0 6px">Contoh Kiri</p>'+lHTML+'</div><div style="font-size:28px">🪞</div><div><p style="text-align:center;font-weight:700;margin:0 0 6px">Cermin Kanan</p>'+rHTML+'</div></div><p style="text-align:center;font-weight:700;color:#246b59;margin:6px 0">'+(ok?'🎉 Sempurna! Pola simetris berhasil dibuat!':'Ketuk kotak di sisi kanan untuk memilih atau membatalkan.')+'</p><div class="sym-actions"><button class="outline quiet" data-sym-reset="1">↺ Mulai Ulang Papan</button></div>';
  return ok;
}

function initCanvasView(){
  if(!canvasInited){
    const cv=$('drawCanvas'),ctx=cv.getContext('2d');
    const pos=e=>{const r=cv.getBoundingClientRect();const x=(e.touches?e.touches[0].clientX:e.clientX)-r.left;const y=(e.touches?e.touches[0].clientY:e.clientY)-r.top;return[x*(cv.width/r.width),y*(cv.height/r.height)];};
    cv.onpointerdown=e=>{
      const p=pos(e);activeStroke={color:drawColor,pts:[p]};
      ctx.setLineDash([]);ctx.strokeStyle=drawColor;ctx.lineWidth=8;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.beginPath();ctx.moveTo(p[0],p[1]);
    };
    cv.onpointermove=e=>{if(!activeStroke)return;const p=pos(e);activeStroke.pts.push(p);ctx.lineTo(p[0],p[1]);ctx.stroke();};
    window.addEventListener('pointerup',()=>{if(activeStroke){strokes.push(activeStroke);activeStroke=null;syncUndoBtn();}});
    canvasInited=true;
  }
  renderCanvasTemplate(false);
}

$('canvasMode').onchange=()=>renderCanvasTemplate(true);
$('newCanvasBtn').onclick=()=>renderCanvasTemplate(true);
$('undoCanvasBtn').onclick=()=>{if(strokes.length){strokes.pop();renderCanvasTemplate(false);}};
$('clearCanvasBtn').onclick=()=>{strokes=[];renderCanvasTemplate(false);};
$('finishCanvasBtn').onclick=()=>{
  const p=getActiveProfile(),sel=$('canvasMode'),label=sel.selectedOptions[0].text;
  const nextOpt=sel.options[(sel.selectedIndex+1)%sel.options.length];
  speakIndonesian('Yeay '+p.name+', misi berhasil! Hebat sekali!');
  showCelebration({
    emoji:'🎉',stars:'⭐⭐⭐',
    title:'Yeay, '+p.name+', Misi Berhasil!',
    msg:'Hebat sekali! Latihan "'+label+'" selesai dengan penuh fokus.',
    confetti:true,sound:'win',
    extraBtn:{label:'⟳ Ulangi',onClick:()=>renderCanvasTemplate(true)},
    primaryBtn:{label:'Lanjut: '+nextOpt.text.split('(')[0].trim()+' ›',onClick:advanceCanvasNext}
  });
};
$('printCanvasBtn').onclick=()=>{
  const mode=$('canvasMode').value;
  if(mode==='symmetry'){window.print();return;}
  const p=getActiveProfile(),dataUrl=$('drawCanvas').toDataURL('image/png');
  $('printRoot').innerHTML='<section class="paper"><div class="paper-brand">✳ BrainFit Studio v3.2 <span>KANVAS MOTORIK &amp; LABIRIN</span></div><h3>'+esc($('canvasMode').selectedOptions[0].text)+'</h3><p class="paper-instruction">'+esc(CANVAS_DESC[mode]||'')+'</p><div class="name-line"><span>Peserta: '+esc(p.avatar+' '+p.name)+'</span><span>Tanggal: '+new Date().toLocaleDateString('id-ID')+'</span></div><img src="'+dataUrl+'" style="width:100%;border:1px solid #d5e0d9;border-radius:8px;margin-top:8px"></section>';
  window.print();
};

// === KEYS, PRINT, HISTORY, LIBRARY ===
function keys(){return state.sheets.map((s,p)=>'<div class="key-page"><b>Halaman '+(p+1)+'</b><div class="key-items">'+s.map((q,i)=>'<span>'+(i+1)+'. '+esc(q.answer)+'</span>').join('')+'</div></div>').join('');}
function printSheet(include){
  $('printRoot').innerHTML=state.sheets.map((s,p)=>'<section class="paper '+state.ink+' '+state.age+'">'+paper(p,false)+'</section>').join('')+(include?'<section class="paper '+state.ink+'"><div class="paper-brand">✳ BrainFit Studio</div><h3>Kunci jawaban</h3>'+keys()+'</section>':'');
  window.print();
}
function readHistory(){try{return JSON.parse(localStorage.getItem('brainfit-history')||'[]')}catch{return []}}
function saveHistory(score,total){
  try{
    const p=getActiveProfile();
    let entries=readHistory();
    entries.unshift({
      date:new Date().toISOString(),name:title(),age:AGE[state.age].name,level:state.level,
      score,total,page:state.page+1,
      profileId:p.id,profileName:p.name,profileAvatar:p.avatar
    });
    localStorage.setItem('brainfit-history',JSON.stringify(entries.slice(0,200)));
  }catch{}
}
function renderHistory(){
  const scope=$('historyScope').value,p=getActiveProfile();
  let allH=readHistory();
  let h=scope==='all'?allH:allH.filter(r=>r.profileId===p.id);
  const obsCount=Object.keys(readObs(p.id)).length;
  let obsBanner='<div class="history-row" style="background:#f0f8f2;padding:10px 12px;border-radius:10px;margin-bottom:10px"><div><b>Rekap Silabus '+esc(p.avatar+' '+p.name)+'</b><br><small>'+obsCount+' dari 30 sesi sudah dicatat (MM / BB / M)</small></div><button class="outline quiet" data-view="syllabus">Buka Silabus</button></div>';
  $('historyContent').innerHTML=obsBanner+(h.length
    ?h.map(r=>'<div class="history-row"><div>'+(scope==='all'?'<span class="player-tag">'+esc((r.profileAvatar||'👤')+' '+(r.profileName||'Pemain'))+'</span>':'')+'<b>'+esc(r.name)+'</b><br><small>'+esc(r.age)+' · Level '+r.level+' · Hal '+r.page+' · '+new Date(r.date).toLocaleDateString('id-ID')+'</small></div><strong>'+r.score+' / '+r.total+'</strong></div>').join('')+'<button id="clearHistory" class="outline quiet" style="margin-top:12px">'+(scope==='all'?'Hapus semua riwayat':'Hapus riwayat '+esc(p.name))+'</button>'
    :'<p style="color:var(--muted);margin:8px 0 12px">Belum ada riwayat skor. Selesaikan satu sesi di mode Main untuk menyimpan hasil otomatis.</p><button class="primary quiet" data-view="studio">Mulai latihan</button>');
  let c=$('clearHistory');
  if(c)c.onclick=()=>{
    if(scope==='all'){
      if(confirm('Hapus seluruh riwayat skor semua pemain?')){localStorage.removeItem('brainfit-history');renderHistory();}
    }else{
      if(confirm('Hapus riwayat skor untuk '+p.name+'?')){
        localStorage.setItem('brainfit-history',JSON.stringify(allH.filter(r=>r.profileId!==p.id)));
        renderHistory();
      }
    }
  };
}
function renderLibrary(){
  let filter=$('filterAge').value;
  $('activityCards').innerHTML=ACTIVITIES.filter(a=>filter==='all'||a.ages.includes(filter)).map(a=>'<button class="activity-card" data-launch="'+a.id+'"><span class="activity-icon" style="background:'+a.color+'">'+a.icon+'</span><small>'+a.skill+'</small><h2>'+a.name+'</h2><p>'+a.desc+'</p><span class="launch">Mainkan ›</span></button>').join('');
}

$('filterAge').innerHTML+=[...ages].map(([a])=>'<option value="'+a+'">'+AGE[a].name+'</option>').join('');
$('historyScope').onchange=renderHistory;

// === PROFILE MODAL (ADD + EDIT + DELETE) ===
function openProfileModal(){resetProfileForm();renderProfileDialog();$('profileDialog').showModal();}
$('openProfilesBtn').onclick=openProfileModal;
$('navProfiles').onclick=()=>{closeDrawer();openProfileModal();};
$('closeProfile').onclick=()=>{resetProfileForm();$('profileDialog').close();};
$('cancelEditBtn').onclick=()=>{resetProfileForm();renderProfileDialog();};
$('nextTurnBtn').onclick=nextTurn;

$('saveProfileBtn').onclick=()=>{
  const name=$('profName').value.trim();
  const age=$('profAge').value;
  const level=Number($('profLevel').value)||1;
  const theme=$('profTheme').value||'animals';
  if(!name){$('profName').focus();return;}

  if(editingProfileId){
    const p=profiles.find(x=>x.id===editingProfileId);
    if(p){
      p.name=name;p.age=age;p.level=level;p.theme=theme;p.avatar=selectedAvatar;
      saveProfiles();
      try{
        const hist=readHistory().map(h=>h.profileId===p.id?{...h,profileName:p.name,profileAvatar:p.avatar}:h);
        localStorage.setItem('brainfit-history',JSON.stringify(hist));
      }catch{}
      if(p.id===activeProfileId){
        switchProfile(p.id,false);
        $('feedback').textContent='Profil '+p.avatar+' '+p.name+' berhasil diperbarui!';
      }else{
        renderProfileUI();
      }
    }
    resetProfileForm();
    renderProfileDialog();
    playCheerSound('ding');
  }else{
    const id='p'+Date.now();
    profiles.push({id,name,avatar:selectedAvatar,age,level,theme});
    resetProfileForm();
    switchProfile(id,true);
    renderProfileDialog();
    $('profileDialog').close();
  }
};

// === GLOBAL CLICK DELEGATION ===
document.addEventListener('click',e=>{
  let b=e.target.closest('button');if(!b)return;
  if(b.dataset.view){switchView(b.dataset.view);return;}
  if(b.dataset.pickProfile){switchProfile(b.dataset.pickProfile,true);resetProfileForm();$('profileDialog').close();return;}
  if(b.dataset.editProfile){startEditProfile(b.dataset.editProfile);return;}
  if(b.dataset.delProfile){
    if(profiles.length<=1)return;
    const target=profiles.find(x=>x.id===b.dataset.delProfile);
    if(!target||!confirm('Hapus profil "'+target.name+'" beserta catatan observasinya?'))return;
    profiles=profiles.filter(x=>x.id!==target.id);
    localStorage.removeItem('brainfit-obs-'+target.id);
    if(editingProfileId===target.id) resetProfileForm();
    if(activeProfileId===target.id) activeProfileId=profiles[0].id;
    saveProfiles();
    switchProfile(activeProfileId,false);
    renderProfileDialog();
    return;
  }
  if(b.dataset.ava){
    selectedAvatar=b.dataset.ava;
    document.querySelectorAll('.ava-opt').forEach(x=>x.classList.toggle('selected',x===b));
    return;
  }
  if(b.dataset.level){
    state.level=Number(b.dataset.level);
    syncActiveProfilePrefs();settingsNotes();build(true);return;
  }
  if(b.dataset.launch){
    let a=ACTIVITIES.find(a=>a.id===b.dataset.launch);
    let filter=$('filterAge').value;
    if(filter!=='all')state.age=filter;
    if(!a.ages.includes(state.age))state.age=a.ages[0];
    state.activity=a.id;state.theme=['adult','senior'].includes(state.age)?'shapes':'animals';
    state.mode='interactive';
    autoApplyPromptModeForAge();
    syncActiveProfilePrefs();syncAge();build(true);switchView('studio');return;
  }
  if(b.dataset.syl){state.sylAge=b.dataset.syl;renderSyllabus();return;}
  if(b.dataset.obsCode){saveObs(b.dataset.obsCode,b.dataset.obsVal);return;}
  if(b.dataset.obsClear){saveObs(b.dataset.obsClear,'');return;}
  if(b.dataset.sylLaunch){launchSyllabusCode(b.dataset.sylLaunch);return;}
  if(b.dataset.color){
    drawColor=b.dataset.color;
    document.querySelectorAll('.color-dot').forEach(d=>d.classList.toggle('active',d===b));
    return;
  }
  if(b.dataset.sym){
    const k=b.dataset.sym;symUser.has(k)?symUser.delete(k):symUser.add(k);
    const done=renderSymmetryBoard();
    if(done){
      const p=getActiveProfile();
      speakIndonesian('Sempurna '+p.name+'! Pola simetris berhasil dibuat!');
      showCelebration({
        emoji:'🪞',stars:'⭐⭐⭐',
        title:'Sempurna, '+p.name+'!',
        msg:'Pola simetris cermin berhasil diselesaikan dengan tepat sekali!',
        confetti:true,sound:'win',
        extraBtn:{label:'↺ Ulangi',onClick:()=>{symUser.clear();renderSymmetryBoard();}},
        primaryBtn:{label:'Lanjut Latihan Berikutnya ›',onClick:advanceCanvasNext}
      });
    }
    return;
  }
  if(b.dataset.symReset){symUser.clear();renderSymmetryBoard();return;}

  // Speak question button
  if(b.dataset.speakQ){
    const [p,i]=b.dataset.speakQ.split('-').map(Number);
    const q=state.sheets[p]&&state.sheets[p][i];
    if(q) speakIndonesian(getSpokenInstruction(q),b);
    return;
  }

  // Single-question navigation buttons
  if(b.dataset.jumpQ!==undefined){
    state.qIndex=Number(b.dataset.jumpQ);render(true);return;
  }
  if(b.dataset.prevQ){
    if(state.qIndex>0){state.qIndex--;render(true);}
    return;
  }
  if(b.dataset.nextQ){
    const list=state.sheets[state.page]||[];
    if(state.qIndex<list.length-1){state.qIndex++;render(true);}
    return;
  }
  if(b.dataset.finishPage){
    triggerPageCompletionCelebration();return;
  }

  if(b.dataset.clearQ){delete state.answers[b.dataset.clearQ];state.checked=false;$('feedback').textContent='';render();return;}
  if(b.dataset.memory){let k=b.dataset.memory;state.mem[k]=!state.mem[k];delete state.answers[k];state.checked=false;$('feedback').textContent='';render();return;}

  // === INSTANT POSITIVE FEEDBACK & VOICE APPRECIATION ON EVERY ANSWER ===
  if(b.dataset.question){
    let [p,i]=b.dataset.question.split('-').map(Number);
    let q=state.sheets[p][i];
    let val=q.options[Number(b.dataset.option)];
    if(state.answers[b.dataset.question]===val){
      delete state.answers[b.dataset.question];
      state.checked=false;$('feedback').textContent='';render();
      return;
    }
    state.answers[b.dataset.question]=val;
    const isCorrect=(val===q.answer);
    state.checked=false;
    render();
    if(isCorrect){
      playCheerSound('ding');
      launchConfetti(16);
      const list=state.sheets[p];
      const allRight=list.every((item,idx)=>state.answers[p+'-'+idx]===item.answer);
      if(allRight && !state.pageCelebrated[p]){
        setTimeout(()=>triggerPageCompletionCelebration(),550);
      }else{
        speakIndonesian(CHEER_OK_VOICE[(p*7+i)%CHEER_OK_VOICE.length]);
      }
    }else{
      playCheerSound('nudge');
      speakIndonesian(CHEER_TRY_VOICE[(p*3+i)%CHEER_TRY_VOICE.length]);
    }
  }
});

$('ageSelect').onchange=()=>{
  state.age=$('ageSelect').value;
  state.theme=['adult','senior'].includes(state.age)?'shapes':'animals';
  state.promptModeManual=false;
  autoApplyPromptModeForAge();
  syncActiveProfilePrefs();syncAge();build(true);
};
$('activity').onchange=()=>{settingsNotes();build(true);};
$('theme').onchange=()=>{state.theme=$('theme').value;syncActiveProfilePrefs();build(true);};
$('pages').onchange=()=>build(false);
$('ink').onchange=()=>{state.ink=$('ink').value;render();};
$('playLayout').onchange=()=>{state.playLayout=$('playLayout').value;render();};
$('generate').onclick=()=>build(true);
$('resetPage').onclick=resetCurrentPage;
$('newSet').onclick=()=>build(true);
$('prev').onclick=()=>{state.page--;state.qIndex=0;state.checked=false;$('feedback').textContent='';render(true);};
$('next').onclick=()=>{state.page++;state.qIndex=0;state.checked=false;$('feedback').textContent='';render(true);};
$('modePreview').onclick=()=>{stopSpeech();state.mode='preview';$('feedback').textContent='';render();};
$('modeInteractive').onclick=()=>{state.mode='interactive';render(true);};
$('check').onclick=()=>{
  let list=state.sheets[state.page],answered=list.filter((q,i)=>state.answers[state.page+'-'+i]!==undefined).length;
  if(answered<list.length){$('feedback').textContent='Jawab semua soal terlebih dahulu ('+answered+'/'+list.length+').';return;}
  triggerPageCompletionCelebration();
};
$('key').onclick=()=>{$('answerKey').innerHTML=keys();$('keyDialog').showModal();};
$('closeKey').onclick=()=>$('keyDialog').close();
$('print').onclick=()=>printSheet(false);
$('printKey').onclick=()=>{let include=$('includeKey').checked;$('keyDialog').close();printSheet(include);};
$('filterAge').onchange=renderLibrary;

// === PWA: SERVICE WORKER, OFFLINE BADGE & INSTALL PROMPT ===
function syncNet(){
  const el=$('netStatus');if(!el)return;
  el.textContent=navigator.onLine?'Online':'Offline';
  el.classList.toggle('offline',!navigator.onLine);
}
window.addEventListener('online',syncNet);
window.addEventListener('offline',syncNet);
syncNet();

if('serviceWorker' in navigator){
  window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(()=>{});});
}

let deferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();deferredInstall=e;$('installBtn').style.display='inline-flex';
});
$('installBtn').onclick=async()=>{
  if(!deferredInstall)return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall=null;$('installBtn').style.display='none';
};

// Boot with active profile
switchProfile(activeProfileId,false);
renderLibrary();
