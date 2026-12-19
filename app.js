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
let selectedNewAvatar='🦊';

let state={age:'5',level:1,theme:'animals',activity:'pattern',pages:1,ink:'color',mode:'preview',page:0,sheets:[],answers:{},mem:{},checked:false,sylAge:'3'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// === MULTI-USER PROFILE STORE (2+ PEMAIN BERGANTIAN) ===
const PROFILES_KEY='brainfit-profiles-v3';
const ACTIVE_KEY='brainfit-active-profile-v3';

function loadProfiles(){
  try{
    let list=JSON.parse(localStorage.getItem(PROFILES_KEY)||'[]');
    if(!Array.isArray(list)||!list.length){
      // Default 2 starter profiles so turn-taking works out of the box (user can rename/add/delete anytime)
      list=[
        {id:'p1',name:'Pemain 1',avatar:'🧸',age:'5',level:1,theme:'animals'},
        {id:'p2',name:'Pemain 2',avatar:'🦊',age:'4',level:1,theme:'animals'}
      ];
      // Migrate legacy v2.4 observations & history into Pemain 1 if present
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
    return [{id:'p1',name:'Pemain 1',avatar:'🧸',age:'5',level:1,theme:'animals'}];
  }
}

let profiles=loadProfiles();
let activeProfileId=localStorage.getItem(ACTIVE_KEY)||profiles[0].id;
if(!profiles.some(p=>p.id===activeProfileId)) activeProfileId=profiles[0].id;

function saveProfiles(){
  localStorage.setItem(PROFILES_KEY,JSON.stringify(profiles));
  localStorage.setItem(ACTIVE_KEY,activeProfileId);
}
function getActiveProfile(){
  return profiles.find(p=>p.id===activeProfileId)||profiles[0];
}
function getNextProfile(){
  if(profiles.length<2) return null;
  const idx=profiles.findIndex(p=>p.id===activeProfileId);
  return profiles[(idx+1)%profiles.length];
}
function syncActiveProfilePrefs(){
  const p=getActiveProfile();
  if(!p) return;
  p.age=state.age;
  p.level=state.level;
  p.theme=state.theme;
  saveProfiles();
  renderProfileUI();
}
function switchProfile(id, announce=false){
  const p=profiles.find(x=>x.id===id);
  if(!p) return;
  activeProfileId=p.id;
  state.age=p.age||'5';
  state.level=p.level||1;
  state.theme=p.theme||(['adult','senior'].includes(state.age)?'shapes':'animals');
  if(['3','4','5'].includes(state.age)) state.sylAge=state.age;
  saveProfiles();
  renderProfileUI();
  syncAge();
  build();
  renderSyllabus();
  if(!$('history').hidden) renderHistory();
  if(announce){
    $('feedback').textContent='Giliran '+p.avatar+' '+p.name+' ('+AGE[p.age].name+')!';
    playCheerSound('short');
  }
}
function nextTurn(){
  const next=getNextProfile();
  if(!next) return;
  switchProfile(next.id,true);
}

function renderProfileUI(){
  const p=getActiveProfile();
  $('activeAvatar').textContent=p.avatar;
  $('activeName').textContent=p.name;
  $('activeAgeTag').textContent='('+AGE[p.age].name+')';
  const nextBtn=$('nextTurnBtn');
  const next=getNextProfile();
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

function renderProfileDialog(){
  const listEl=$('profileList');
  listEl.innerHTML=profiles.map(p=>{
    const isAct=p.id===activeProfileId;
    const obsCount=Object.keys(readObs(p.id)).length;
    const histCount=readHistory().filter(h=>h.profileId===p.id).length;
    const delBtn=profiles.length>1?'<button class="btn-danger quiet" data-del-profile="'+p.id+'" title="Hapus profil ini">Hapus</button>':'';
    return '<div class="profile-item '+(isAct?'active':'')+'"><button class="profile-main" data-pick-profile="'+p.id+'"><span class="profile-ava-lg">'+p.avatar+'</span><span><b>'+esc(p.name)+(isAct?' · Aktif':'')+'</b><small>'+AGE[p.age].name+' · '+histCount+' skor · '+obsCount+' sesi silabus</small></span></button><div style="display:flex;gap:6px;align-items:center">'+(isAct?'<span class="status-pill">Giliran Ini</span>':'<button class="outline quiet" data-pick-profile="'+p.id+'">Pilih</button>')+delBtn+'</div></div>';
  }).join('');
  $('avatarPicker').innerHTML=AVATARS.map(a=>'<button type="button" class="ava-opt '+(a===selectedNewAvatar?'selected':'')+'" data-ava="'+a+'">'+a+'</button>').join('');
}

// === CELEBRATION, CONFETTI & CHEERFUL SOUND (BALANCED WEB AUDIO API) ===
let soundOn = localStorage.getItem('brainfit-sound') !== 'off';
function syncSoundBtn(){
  const b=$('soundBtn');
  if(b) b.textContent=soundOn?'🔊 ON':'🔇 OFF';
}
if($('soundBtn')){
  $('soundBtn').onclick=()=>{
    soundOn=!soundOn;
    localStorage.setItem('brainfit-sound',soundOn?'on':'off');
    syncSoundBtn();
    if(soundOn) playCheerSound('short');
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
      : kind==='try'
      ? [{f:523.25,d:0.18},{f:587.33,d:0.18},{f:659.25,d:0.30}]
      : [{f:659.25,d:0.14},{f:880.0,d:0.24}];

    let cursor = ctx.currentTime + 0.04;
    notes.forEach(({f, d}) => {
      const vol = f < 600 ? 0.36 : f < 850 ? 0.30 : 0.24;
      const osc1 = ctx.createOscillator(), osc2 = ctx.createOscillator();
      osc1.type = 'triangle'; osc1.frequency.setValueAtTime(f, cursor);
      osc2.type = 'sine'; osc2.frequency.setValueAtTime(f * 2, cursor);
      const g1 = ctx.createGain(), g2 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, cursor);
      g1.gain.linearRampToValueAtTime(vol, cursor + 0.02);
      g1.gain.exponentialRampToValueAtTime(0.0001, cursor + d + 0.14);
      g2.gain.setValueAtTime(0.0001, cursor);
      g2.gain.linearRampToValueAtTime(vol * 0.25, cursor + 0.02);
      g2.gain.exponentialRampToValueAtTime(0.0001, cursor + d + 0.10);
      osc1.connect(g1); g1.connect(comp);
      osc2.connect(g2); g2.connect(comp);
      osc1.start(cursor); osc1.stop(cursor + d + 0.16);
      osc2.start(cursor); osc2.stop(cursor + d + 0.12);
      cursor += d * 0.78;
    });
  }catch{}
}

function launchConfetti(count=52){
  const layer=document.createElement('div');
  layer.className='confetti-layer';
  const colors=['#28775d','#f59e0b','#ef4444','#3b82f6','#a855f7','#10b981','#ec4899'];
  for(let i=0;i<count;i++){
    const el=document.createElement('span');
    el.className='confetti-piece';
    el.style.left=Math.random()*100+'vw';
    el.style.background=colors[i%colors.length];
    el.style.animationDuration=(1.8+Math.random()*1.4)+'s';
    el.style.animationDelay=(Math.random()*0.35)+'s';
    el.style.transform='rotate('+(Math.random()*360)+'deg)';
    layer.appendChild(el);
  }
  document.body.appendChild(layer);
  setTimeout(()=>layer.remove(),3600);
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
    state.page++;
    state.checked=false;
    $('feedback').textContent='';
    render();
    return;
  }
  if(state.level < 5){
    state.level++;
    state.mode='interactive';
    syncActiveProfilePrefs();
    settingsNotes();
    build();
    $('feedback').textContent='Selamat naik ke Level '+state.level+' ('+levelNames[state.level-1]+')!';
    return;
  }
  state.mode='interactive';
  build();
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
    $('canvasMode').value=s.launch.mode;
    switchView('canvas');
    renderCanvasTemplate(true);
  }else{
    state.age=s.launch.age;
    state.activity=s.launch.activity;
    state.theme=s.launch.theme;
    state.level=s.launch.level;
    state.mode='interactive';
    syncAge();build();switchView('studio');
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
  $('ages').innerHTML=ages.map(([id,icon,sub,color])=>'<button class="age-card '+(state.age===id?'selected':'')+'" data-age="'+id+'"><span class="age-icon" style="background:'+color+'">'+icon+'</span><span><b>'+AGE[id].name+'</b><small>'+sub+'</small></span></button>').join('');
  let available=ACTIVITIES.filter(a=>a.ages.includes(state.age));
  if(state.activity!=='mix'&&!available.some(a=>a.id===state.activity))state.activity='mix';
  $('activity').innerHTML='<option value="mix">Campuran latihan</option>'+available.map(a=>'<option value="'+a.id+'">'+a.name+'</option>').join('');
  $('activity').value=state.activity;
  $('theme').value=state.theme;
  settingsNotes();
}

function settingsNotes(){
  let a=ACTIVITIES.find(a=>a.id===$('activity').value);
  $('activityDesc').textContent=a?a.desc:'Variasi beberapa keterampilan dalam satu lembar.';
  $('levels').innerHTML=levelNames.map((name,i)=>'<button class="level '+(state.level===i+1?'selected':'')+'" data-level="'+(i+1)+'" title="'+name+'">'+(i+1)+'</button>').join('');
  $('levelDesc').textContent=levelNames[state.level-1]+' · Level '+state.level+'/5';
}

function build(){
  state.activity=$('activity').value;
  state.theme=$('theme').value;
  state.pages=Number($('pages').value);
  state.ink=$('ink').value;
  state.page=0;state.answers={};state.mem={};state.checked=false;
  state.sheets=generate(state);
  $('feedback').textContent='';
  render();
}

function resetCurrentPage(){
  const prefix=state.page+'-';
  Object.keys(state.answers).forEach(k=>{if(k.startsWith(prefix))delete state.answers[k];});
  Object.keys(state.mem).forEach(k=>{if(k.startsWith(prefix))delete state.mem[k];});
  state.checked=false;
  $('feedback').textContent='Pilihan di halaman '+(state.page+1)+' telah dikosongkan. Silakan mulai ulang!';
  render();
}

function title(){return state.activity==='mix'?'Campuran Latihan':ACTIVITIES.find(a=>a.id===state.activity).name;}

function question(q,p,i,interactive){
  const key=p+'-'+i,selected=state.answers[key],memory=q.kind==='memory',hidden=interactive&&memory&&state.mem[key]===true,locked=interactive&&memory&&!hidden;
  const clearBtn=interactive&&selected!==undefined?'<button class="qclear" data-clear-q="'+key+'" title="Batalkan pilihan">× Batal</button>':'';
  const grid=q.grid?'<div class="qgrid '+q.kind+'" style="grid-template-columns:repeat('+q.size+',1fr)">'+q.grid.map((v,j)=>'<span class="cell '+(j===q.start?'start':'')+' '+(v==='?'?'blank':'')+'">'+esc(v)+'</span>').join('')+'</div>':'';
  let display='';
  if(q.display.length){
    if(q.kind==='stroop') display='<div class="symbols stroop"><span style="color:'+q.stroopColor+'">'+esc(q.display[0])+'</span></div>';
    else if(q.kind==='size') display='';
    else display='<div class="symbols '+q.kind+(hidden?' hidden-memory':'')+'">'+(hidden?'Gambar ditutup':q.display.map(v=>'<span>'+esc(v)+'</span>').join(''))+'</div>';
  }
  const memoryButton=interactive&&memory?'<button class="memory-action" data-memory="'+key+'">'+(hidden?'Lihat kembali (reset)':'Sudah ingat — tutup gambar')+'</button>':'';
  const sizePx={'Sangat Kecil':15,'Kecil':20,'Sedang':28,'Besar':38};
  const options=q.options.map((v,j)=>{
    let cl='option '+(q.kind==='mirror'||q.kind==='stroop'?'long ':'')+(q.kind==='size'?'size-opt ':'');
    let labelHTML=q.kind==='size'?'<span style="font-size:'+(sizePx[v]||24)+'px;line-height:1.1">'+esc(q.sizeIcon)+'</span><small>'+esc(v)+'</small>':esc(v);
    if(interactive){
      if(selected===v)cl+=' chosen';
      if(state.checked&&p===state.page){if(v===q.answer)cl+=' correct';else if(v===selected)cl+=' wrong';}
      return '<button class="'+cl+'" data-question="'+key+'" data-option="'+j+'" '+(locked?'disabled':'')+' aria-pressed="'+(selected===v)+'">'+labelHTML+'</button>';
    }
    return '<span class="'+cl+' print-option">'+labelHTML+'</span>';
  }).join('');
  return '<article class="question"><div class="qhead"><p class="qprompt"><span class="qnum">'+(i+1)+'</span><span>'+esc(q.prompt)+'</span></p>'+clearBtn+'</div>'+grid+display+memoryButton+'<div class="options">'+options+'</div></article>';
}

function paper(p,interactive=false){
  let list=state.sheets[p];
  const prof=getActiveProfile();
  return '<div class="paper-brand">✳ BrainFit Studio <span>'+esc(AGE[state.age].name)+' • LEVEL '+state.level+'</span></div><h3>'+esc(title())+'</h3><p class="paper-instruction">'+(interactive?'Pilih jawaban yang benar (klik ulang atau "× Batal" untuk membatalkan).':'Lingkari jawaban yang benar. Untuk soal memori, tutup gambar sebelum menjawab.')+'</p><div class="name-line"><span>Peserta: '+esc(prof.avatar+' '+prof.name)+'</span><span>Tanggal: '+new Date().toLocaleDateString('id-ID')+'</span></div><div class="questions">'+list.map((q,i)=>question(q,p,i,interactive)).join('')+'</div><div class="paper-foot"><span>BrainFit Studio v3.0 · Multi-Player</span><span>'+(p+1)+' / '+state.sheets.length+'</span></div>';
}

function render(){
  let interactive=state.mode==='interactive';
  const prof=getActiveProfile();
  $('previewTitle').textContent=title();
  $('summary').textContent=prof.avatar+' '+prof.name+' · '+AGE[state.age].name+' · Lv '+state.level+' · '+state.sheets.length+' hal ('+state.sheets.flat().length+' soal)';
  $('pageNum').textContent=(state.page+1)+' / '+state.sheets.length;
  $('prev').disabled=state.page===0;
  $('next').disabled=state.page===state.sheets.length-1;
  $('paper').className='paper '+state.ink+' '+state.age;
  $('paper').innerHTML=paper(state.page,interactive);
  $('modePreview').classList.toggle('selected',!interactive);
  $('modeInteractive').classList.toggle('selected',interactive);
  $('check').hidden=!interactive;
  $('resetPage').hidden=!interactive;
  $('newSet').hidden=!interactive;
  $('print').hidden=interactive;
  $('paperSize').textContent=interactive?'Mode Interaktif':'A4 · Portrait';
}

function switchView(view){
  document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!==view);
  document.querySelectorAll('.nav').forEach(v=>v.classList.toggle('active',v.dataset.view===view));
  $('crumb').textContent=({studio:'Worksheet Studio',syllabus:'Silabus 3–5 Tahun',canvas:'Kanvas & Labirin',library:'Bank Latihan',history:'Riwayat & Laporan',guide:'Panduan'})[view]||view;
  document.querySelector('.sidebar').classList.remove('open');
  if(view==='history')renderHistory();
  if(view==='library')renderLibrary();
  if(view==='syllabus')renderSyllabus();
  if(view==='canvas')initCanvasView();
  window.scrollTo(0,0);
}

// === SILABUS & OBSERVASI PER PROFIL ===
function readObs(pid=activeProfileId){try{return JSON.parse(localStorage.getItem('brainfit-obs-'+pid)||'{}')}catch{return {}}}
function saveObs(code,val){
  const pid=activeProfileId;
  const obs=readObs(pid);
  const wasSame=obs[code]===val;
  if(!val||wasSame) delete obs[code];
  else obs[code]=val;
  localStorage.setItem('brainfit-obs-'+pid,JSON.stringify(obs));
  renderSyllabus();
  if(val==='M'&&!wasSame){
    const idx=SYLLABUS.findIndex(x=>x.code===code);
    const s=SYLLABUS[idx];
    const nextS=idx>=0&&idx<SYLLABUS.length-1?SYLLABUS[idx+1]:null;
    const p=getActiveProfile();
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
    if(wuSec<=0){clearInterval(wuInterval);wuInterval=null;$('warmupClock').textContent='Selesai!';$('warmupBtn').textContent='⟳ Ulang';}
  },1000);
};
$('warmupResetBtn').onclick=()=>{
  if(wuInterval){clearInterval(wuInterval);wuInterval=null;}
  wuSec=120;$('warmupClock').textContent='02:00';$('warmupBtn').textContent='▶ Mulai';
};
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
  $('printRoot').innerHTML='<section class="paper"><div class="paper-brand">✳ BrainFit Studio v3.0 <span>SILABUS USIA '+state.sylAge+' TAHUN</span></div><h3>Laporan Observasi Perkembangan (MM / BB / M)</h3><div class="name-line"><span>Nama Anak: '+esc(p.avatar+' '+p.name)+'</span><span>Tanggal: '+new Date().toLocaleDateString('id-ID')+'</span></div><table class="obs-table"><thead><tr><th>Kode</th><th>Sesi</th><th>Aktivitas</th><th>Kemampuan</th><th>Status</th></tr></thead><tbody>'+rows+'</tbody></table><p class="paper-instruction" style="margin-top:12px"><b>Keterangan:</b> MM = Mulai Mengenal · BB = Berkembang dengan Bantuan · M = Mandiri. Catatan ini bersifat observasi edukatif, bukan asesmen diagnosis klinis.</p></section>';
  window.print();
};

// === KANVAS MOTORIK, BILATERAL, LABIRIN & SIMETRI ===
let canvasInited=false,drawColor='#28775d',currentMaze=null,symUser=new Set();
let strokes=[],activeStroke=null;

const CANVAS_DESC={
  trace:'Tebalkan 4 jenis jalur (lurus, lengkung, zigzag, gelombang) dari kiri ke kanan.',
  bilateral:'Pegang dua jari/stylus (kiri & kanan), ikuti pola cermin dari titik tengah ke luar bersamaan.',
  lazy8:'Ikuti jalur angka 8 tidur (Lazy 8) mulai dari titik merah di tengah secara perlahan.',
  maze4:'Labirin jalur lebar 4×4. Tarik garis dari Roket ke Planet tanpa menabrak dinding.',
  maze5:'Labirin 5×5 dengan beberapa belokan. Bantu Kelinci pulang ke Rumah.',
  maze7:'Labirin 7×7 dengan persimpangan dan jalan buntu. Bantu Beruang menuju Bunga.',
  maze9:'Labirin bertingkat 9×9. Bantu Kucing menemukan Bintang di pojok kanan bawah.',
  dots:'Hubungkan titik dari angka 1 sampai 10 secara berurutan untuk membentuk gambar rumah.',
  symmetry:'Ketuk kotak di sisi kanan agar menjadi cerminan simetris dari pola hijau di sisi kiri!'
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
  ctx.setLineDash([]);ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';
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
    const ys=[75,190,310,425],L=['🐱','🐰','🐻','🐟'],R=['🏠','🌸','🌳','🐳'];
    ctx.font='40px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.strokeStyle='#94a3b8';ctx.lineWidth=5;ctx.setLineDash([14,12]);
    ys.forEach((y,i)=>{
      ctx.fillText(L[i],65,y);ctx.fillText(R[i],W-65,y);ctx.beginPath();
      for(let x=125;x<=W-125;x+=6){
        const t=(x-125)/(W-250);
        const dy=i===0?0:i===1?-Math.sin(t*Math.PI*2)*34:i===2?((Math.floor(t*8)%2)?-30:30):Math.sin(t*Math.PI*4)*28;
        if(x===125)ctx.moveTo(x,y+dy);else ctx.lineTo(x,y+dy);
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);
  }else if(mode==='bilateral'||mode==='lazy8'){
    ctx.strokeStyle='#cbd5e1';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W/2,20);ctx.lineTo(W/2,H-20);ctx.stroke();
    ctx.strokeStyle='#69b8a4';ctx.lineWidth=6;ctx.setLineDash([14,10]);
    if(mode==='lazy8'){
      ctx.beginPath();
      for(let k=0;k<=120;k++){const t=k/120*Math.PI*2;const x=W/2+320*Math.sin(t),y=H/2+145*Math.sin(2*t);if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
      ctx.stroke();
    }else{
      [150,350].forEach(cy=>[-1,1].forEach(side=>{
        ctx.beginPath();
        for(let k=0;k<=40;k++){const t=k/40;const x=W/2+side*(30+t*340),y=cy-Math.sin(t*Math.PI*2)*60;if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
        ctx.stroke();
      }));
    }
    ctx.setLineDash([]);ctx.fillStyle='#dc2626';ctx.beginPath();ctx.arc(W/2,H/2,12,0,Math.PI*2);ctx.fill();
  }else if(mode==='dots'){
    const pts=[[250,425],[250,225],[180,225],[420,65],[660,225],[590,225],[590,425],[485,425],[485,305],[355,305]];
    ctx.fillStyle='#244d46';ctx.font='bold 24px sans-serif';
    pts.forEach(([x,y],i)=>{ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fill();ctx.fillText(String(i+1),x+16,y-10);});
  }else if(mode.startsWith('maze')){
    const cfg={maze4:[4,'🚀','🪐'],maze5:[5,'🐰','🏠'],maze7:[7,'🐻','🌸'],maze9:[9,'🐱','⭐']}[mode];
    drawMazeCanvas(ctx,W,H,cfg[0],cfg[1],cfg[2]);
  }
  replayStrokes(ctx);syncUndoBtn();
}

function renderSymmetryBoard(){
  const leftPat=['0-2','1-1','1-2','2-0','2-1','2-2','3-1','3-2','4-2'];
  const target=leftPat.map(k=>{const[r,c]=k.split('-').map(Number);return r+'-'+(2-c);});
  let lHTML='<div class="sym-grid" style="grid-template-columns:repeat(3,46px)">';
  let rHTML='<div class="sym-grid" style="grid-template-columns:repeat(3,46px)">';
  for(let r=0;r<5;r++)for(let c=0;c<3;c++){
    const k=r+'-'+c;
    lHTML+='<div class="sym-cell '+(leftPat.includes(k)?'filled':'')+'"></div>';
    rHTML+='<button class="sym-cell '+(symUser.has(k)?'user-filled':'')+'" data-sym="'+k+'"></button>';
  }
  lHTML+='</div>';rHTML+='</div>';
  const ok=symUser.size===target.length&&target.every(k=>symUser.has(k));
  $('symHost').innerHTML='<div class="sym-wrap"><div><p style="text-align:center;font-weight:700;margin:0 0 6px">Contoh Kiri</p>'+lHTML+'</div><div style="font-size:26px">🪞</div><div><p style="text-align:center;font-weight:700;margin:0 0 6px">Cermin Kanan</p>'+rHTML+'</div></div><p style="text-align:center;font-weight:700;color:#246b59;margin:6px 0">'+(ok?'🎉 Sempurna! Pola simetris berhasil dibuat!':'Ketuk kotak di sisi kanan untuk memilih atau membatalkan.')+'</p><div class="sym-actions"><button class="outline quiet" data-sym-reset="1">↺ Mulai Ulang Papan</button></div>';
  return ok;
}

function initCanvasView(){
  if(!canvasInited){
    const cv=$('drawCanvas'),ctx=cv.getContext('2d');
    const pos=e=>{const r=cv.getBoundingClientRect();const x=(e.touches?e.touches[0].clientX:e.clientX)-r.left;const y=(e.touches?e.touches[0].clientY:e.clientY)-r.top;return[x*(cv.width/r.width),y*(cv.height/r.height)];};
    cv.onpointerdown=e=>{
      const p=pos(e);activeStroke={color:drawColor,pts:[p]};
      ctx.setLineDash([]);ctx.strokeStyle=drawColor;ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';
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
  $('printRoot').innerHTML='<section class="paper"><div class="paper-brand">✳ BrainFit Studio v3.0 <span>KANVAS MOTORIK &amp; LABIRIN</span></div><h3>'+esc($('canvasMode').selectedOptions[0].text)+'</h3><p class="paper-instruction">'+esc(CANVAS_DESC[mode]||'')+'</p><div class="name-line"><span>Peserta: '+esc(p.avatar+' '+p.name)+'</span><span>Tanggal: '+new Date().toLocaleDateString('id-ID')+'</span></div><img src="'+dataUrl+'" style="width:100%;border:1px solid #d5e0d9;border-radius:8px;margin-top:8px"></section>';
  window.print();
};

// === KEYS, PRINT, HISTORY (PER PROFILE / ALL), LIBRARY ===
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
  let obsBanner='<div class="history-row" style="background:#f0f8f2;padding:10px 12px;border-radius:10px;margin-bottom:12px"><div><b>Rekap Silabus '+esc(p.avatar+' '+p.name)+'</b><br><small>'+obsCount+' dari 30 sesi sudah dicatat (MM / BB / M)</small></div><button class="outline quiet" data-view="syllabus">Buka Silabus</button></div>';
  $('historyContent').innerHTML=obsBanner+(h.length
    ?h.map(r=>'<div class="history-row"><div>'+(scope==='all'?'<span class="player-tag">'+esc((r.profileAvatar||'👤')+' '+(r.profileName||'Pemain'))+'</span>':'')+'<b>'+esc(r.name)+'</b><br><small>'+esc(r.age)+' · Level '+r.level+' · Hal '+r.page+' · '+new Date(r.date).toLocaleDateString('id-ID')+'</small></div><strong>'+r.score+' / '+r.total+'</strong></div>').join('')+'<button id="clearHistory" class="outline quiet" style="margin-top:14px">'+(scope==='all'?'Hapus semua riwayat':'Hapus riwayat '+esc(p.name))+'</button>'
    :'<p style="color:var(--muted);margin:8px 0 12px">Belum ada riwayat skor untuk tampilan ini. Kerjakan satu halaman di mode Interaktif lalu klik Periksa jawaban.</p><button class="primary quiet" data-view="studio">Mulai latihan</button>');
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
  $('activityCards').innerHTML=ACTIVITIES.filter(a=>filter==='all'||a.ages.includes(filter)).map(a=>'<button class="activity-card" data-launch="'+a.id+'"><span class="activity-icon" style="background:'+a.color+'">'+a.icon+'</span><small>'+a.skill+'</small><h2>'+a.name+'</h2><p>'+a.desc+'</p><span class="launch">Buat latihan ›</span></button>').join('');
}

$('filterAge').innerHTML+=[...ages].map(([a])=>'<option value="'+a+'">'+AGE[a].name+'</option>').join('');
$('historyScope').onchange=renderHistory;

// === PROFILE DIALOG EVENTS ===
function openProfileModal(){renderProfileDialog();$('profileDialog').showModal();}
$('openProfilesBtn').onclick=openProfileModal;
$('navProfiles').onclick=()=>{document.querySelector('.sidebar').classList.remove('open');openProfileModal();};
$('closeProfile').onclick=()=>$('profileDialog').close();
$('nextTurnBtn').onclick=nextTurn;

$('addProfileBtn').onclick=()=>{
  const name=$('newProfileName').value.trim();
  const age=$('newProfileAge').value;
  if(!name){$('newProfileName').focus();return;}
  const id='p'+Date.now();
  const theme=['adult','senior'].includes(age)?'shapes':'animals';
  profiles.push({id,name,avatar:selectedNewAvatar,age,level:1,theme});
  $('newProfileName').value='';
  switchProfile(id,true);
  renderProfileDialog();
  $('profileDialog').close();
};

// === GLOBAL CLICK DELEGATION ===
document.addEventListener('click',e=>{
  let b=e.target.closest('button');if(!b)return;
  if(b.dataset.view){switchView(b.dataset.view);return;}
  if(b.dataset.pickProfile){switchProfile(b.dataset.pickProfile,true);$('profileDialog').close();return;}
  if(b.dataset.delProfile){
    if(profiles.length<=1)return;
    const target=profiles.find(x=>x.id===b.dataset.delProfile);
    if(!target||!confirm('Hapus profil "'+target.name+'" beserta catatan observasinya?'))return;
    profiles=profiles.filter(x=>x.id!==target.id);
    localStorage.removeItem('brainfit-obs-'+target.id);
    if(activeProfileId===target.id) activeProfileId=profiles[0].id;
    saveProfiles();
    switchProfile(activeProfileId,false);
    renderProfileDialog();
    return;
  }
  if(b.dataset.ava){
    selectedNewAvatar=b.dataset.ava;
    document.querySelectorAll('.ava-opt').forEach(x=>x.classList.toggle('selected',x===b));
    return;
  }
  if(b.dataset.age){
    state.age=b.dataset.age;
    state.theme=['adult','senior'].includes(state.age)?'shapes':'animals';
    syncActiveProfilePrefs();syncAge();build();return;
  }
  if(b.dataset.level){
    state.level=Number(b.dataset.level);
    syncActiveProfilePrefs();settingsNotes();build();return;
  }
  if(b.dataset.launch){
    let a=ACTIVITIES.find(a=>a.id===b.dataset.launch);
    let filter=$('filterAge').value;
    if(filter!=='all')state.age=filter;
    if(!a.ages.includes(state.age))state.age=a.ages[0];
    state.activity=a.id;state.theme=['adult','senior'].includes(state.age)?'shapes':'animals';
    syncActiveProfilePrefs();syncAge();build();switchView('studio');return;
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
  if(b.dataset.clearQ){delete state.answers[b.dataset.clearQ];state.checked=false;$('feedback').textContent='';render();return;}
  if(b.dataset.memory){let k=b.dataset.memory;state.mem[k]=!state.mem[k];delete state.answers[k];state.checked=false;$('feedback').textContent='';render();return;}
  if(b.dataset.question){
    let [p,i]=b.dataset.question.split('-').map(Number);
    let val=state.sheets[p][i].options[Number(b.dataset.option)];
    if(state.answers[b.dataset.question]===val) delete state.answers[b.dataset.question];
    else state.answers[b.dataset.question]=val;
    state.checked=false;$('feedback').textContent='';render();
  }
});

$('activity').onchange=()=>{settingsNotes();build();};
$('theme').onchange=()=>{state.theme=$('theme').value;syncActiveProfilePrefs();build();};
$('pages').onchange=build;
$('ink').onchange=()=>{state.ink=$('ink').value;render();};
$('generate').onclick=build;
$('resetPage').onclick=resetCurrentPage;
$('newSet').onclick=build;
$('prev').onclick=()=>{state.page--;state.checked=false;$('feedback').textContent='';render();};
$('next').onclick=()=>{state.page++;state.checked=false;$('feedback').textContent='';render();};
$('modePreview').onclick=()=>{state.mode='preview';$('feedback').textContent='';render();};
$('modeInteractive').onclick=()=>{state.mode='interactive';render();};
$('check').onclick=()=>{
  let list=state.sheets[state.page],answered=list.filter((q,i)=>state.answers[state.page+'-'+i]!==undefined).length;
  if(answered<list.length){$('feedback').textContent='Jawab semua soal terlebih dahulu ('+answered+'/'+list.length+').';return;}
  let score=list.filter((q,i)=>state.answers[state.page+'-'+i]===q.answer).length;
  if(!state.checked)saveHistory(score,list.length);
  state.checked=true;render();
  const p=getActiveProfile(),ratio=score/list.length;
  $('feedback').textContent='Hasil '+p.name+' (Hal '+(state.page+1)+'): '+score+'/'+list.length+' benar.';
  const nextLabel = state.page < state.sheets.length - 1
    ? 'Lanjut Hal '+(state.page+2)+' ›'
    : state.level < 5
    ? 'Lanjut Level '+(state.level+1)+' ›'
    : '⟳ Soal Baru (Lv 5)';
  if(score===list.length){
    showCelebration({
      emoji:'🏆',stars:'⭐⭐⭐',
      title:'Wah, '+p.name+', Hebat Sekali!',
      msg:'Misi selesai sempurna! Semua '+list.length+' soal berhasil dijawab dengan benar.',
      confetti:true,sound:'win',
      extraBtn:{label:'Tutup',onClick:null},
      primaryBtn:{label:nextLabel,onClick:advanceStudioNext}
    });
  }else if(ratio>=0.6){
    showCelebration({
      emoji:'🌟',stars:'⭐⭐',
      title:'Keren, '+p.name+', Kamu Berhasil!',
      msg:'Kamu menjawab '+score+' dari '+list.length+' soal dengan benar.',
      confetti:true,sound:'win',
      extraBtn:{label:'↺ Coba Lagi',onClick:resetCurrentPage},
      primaryBtn:{label:nextLabel,onClick:advanceStudioNext}
    });
  }else{
    showCelebration({
      emoji:'💪',stars:'⭐',
      title:'Semangat, '+p.name+'!',
      msg:'Kamu sudah menyelesaikan '+score+' dari '+list.length+' soal. Yuk coba lagi pelan-pelan!',
      confetti:false,sound:'try',
      extraBtn:{label:'Tutup',onClick:null},
      primaryBtn:{label:'↺ Mulai Ulang',onClick:resetCurrentPage}
    });
  }
};
$('key').onclick=()=>{$('answerKey').innerHTML=keys();$('keyDialog').showModal();};
$('closeKey').onclick=()=>$('keyDialog').close();
$('print').onclick=()=>printSheet(false);
$('printKey').onclick=()=>{let include=$('includeKey').checked;$('keyDialog').close();printSheet(include);};
$('menu').onclick=()=>document.querySelector('.sidebar').classList.toggle('open');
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
