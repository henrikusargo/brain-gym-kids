(function(root){
const THEMES={
  animals:['🐱','🐶','🐰','🦊','🐼','🐨','🐸','🐵','🦁','🐯','🐹','🐻'],
  fruit:['🍎','🍐','🍊','🍋','🍉','🍇','🍓','🍌','🥝','🍍','🍒','🥭'],
  transport:['🚗','🚕','🚌','🚲','🚂','✈️','🚁','🚢','🚜','🚑','🚒','🚀'],
  sea:['🐠','🐙','🐬','🐳','🦀','🐚','🦐','🦑','🐡','🦈','🐢','⭐'],
  shapes:['●','▲','■','◆','✚','★','⬟','⬢','◉','◈','◒','◐'],
  daily:['☕','🔑','📚','🪴','⌚','🖊️','🎒','👓','🧢','🧤','🧦','🕯️'],
  space:['🚀','🪐','⭐','🌙','☀️','☄️','🛸','🌍','🛰️','🔭','🌠','🌌'],
  nature:['🌸','🌻','🌳','🍀','🍄','🌈','🦋','🐝','🌺','🍁','🌵','🌷']
};
const THEME_NAMES={animals:'Hewan',fruit:'Buah',transport:'Kendaraan',sea:'Laut',shapes:'Bentuk',daily:'Benda Harian',space:'Luar Angkasa',nature:'Alam & Taman'};
const ACTIVITIES=[
  {id:'match',name:'Cari Pasangan',skill:'Persepsi visual',icon:'◉',color:'#e9e5fb',desc:'Pilih objek yang sama persis.',ages:['3','4','5','6','adult','senior']},
  {id:'odd',name:'Temukan yang Berbeda',skill:'Ketelitian',icon:'◈',color:'#fce8d4',desc:'Temukan satu objek yang tidak sama.',ages:['3','4','5','6','adult','senior']},
  {id:'pattern',name:'Lanjutkan Pola',skill:'Pengenalan pola',icon:'▦',color:'#d9f0e8',desc:'Lengkapi urutan gambar atau simbol.',ages:['3','4','5','6','adult','senior']},
  {id:'shadow',name:'Cocokkan Bayangan',skill:'Diskriminasi visual',icon:'◐',color:'#e4e7ec',desc:'Kenali objek berdasarkan siluet bayangannya.',ages:['3','4','5','6']},
  {id:'size',name:'Besar & Kecil',skill:'Visual-spasial',icon:'◎',color:'#fdecc8',desc:'Bandingkan ukuran benda paling besar atau kecil.',ages:['3','4','5']},
  {id:'category',name:'Kelompokkan Benda',skill:'Logika klasifikasi',icon:'⊞',color:'#d8f3dc',desc:'Pilih benda yang sesuai dengan kategori.',ages:['3','4','5','6']},
  {id:'count',name:'Hitung Objek',skill:'Numerasi',icon:'∑',color:'#fce7e7',desc:'Hitung dan pilih jumlah yang benar.',ages:['3','4','5','6','senior']},
  {id:'scan',name:'Cari Simbol',skill:'Fokus & perhatian',icon:'⌕',color:'#dcecf8',desc:'Hitung simbol sasaran di antara pengalih.',ages:['4','5','6','adult','senior']},
  {id:'memory',name:'Memori Visual',skill:'Memori kerja',icon:'◫',color:'#efe2f4',desc:'Ingat urutan, tutup, lalu jawab pertanyaan.',ages:['4','5','6','adult','senior']},
  {id:'direction',name:'Ikuti Arah',skill:'Visual-spasial',icon:'↗',color:'#def0ea',desc:'Ikuti panah untuk menemukan tujuan.',ages:['4','5','6','adult','senior']},
  {id:'rotation',name:'Rotasi Arah',skill:'Rotasi mental',icon:'↻',color:'#e0f2fe',desc:'Tentukan arah panah setelah diputar 90° atau 180°.',ages:['5','6','adult','senior']},
  {id:'cipher',name:'Kode Rahasia',skill:'Memori & sandi',icon:'⚿',color:'#fef3c7',desc:'Terjemahkan rangkaian simbol berdasarkan kunci angka.',ages:['5','6','adult','senior']},
  {id:'sequence',name:'Urutan Angka',skill:'Penalaran logis',icon:'123',color:'#f9edc9',desc:'Temukan angka berikutnya dalam urutan.',ages:['5','6','adult','senior']},
  {id:'math',name:'Hitung Cepat',skill:'Aritmetika',icon:'±',color:'#e5e9fc',desc:'Latih perhitungan mental tanpa batas waktu.',ages:['5','6','adult','senior']},
  {id:'mirror',name:'Cermin Pola',skill:'Visual-spasial',icon:'◧',color:'#dceaf9',desc:'Tentukan urutan pantulan yang tepat.',ages:['5','6','adult','senior']},
  {id:'sudoku',name:'Sudoku Mini',skill:'Pemecahan masalah',icon:'▤',color:'#e8ecd5',desc:'Isi kotak kosong dengan angka yang tepat.',ages:['5','6','adult','senior']},
  {id:'switch',name:'Ganti Aturan',skill:'Fleksibilitas kognitif',icon:'⇄',color:'#fbe6dc',desc:'Pilih jawaban berdasarkan aturan yang berubah.',ages:['6','adult','senior']},
  {id:'stroop',name:'Tantangan Stroop',skill:'Kontrol inhibisi',icon:'◉',color:'#fce7f3',desc:'Fokus pada warna tinta atau teks secara bergantian.',ages:['6','adult','senior']}
];
const AGE={
  3:{name:'3 tahun',cap:4,base:0},
  4:{name:'4 tahun',cap:5,base:1},
  5:{name:'5 tahun',cap:6,base:2},
  6:{name:'6 tahun',cap:6,base:3},
  adult:{name:'Dewasa',cap:8,base:4},
  senior:{name:'Lansia',cap:6,base:2}
};
const rand=(n)=>Math.floor(Math.random()*n),pick=a=>a[rand(a.length)],shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n));
function uniqueChoices(answer,others,n){return shuffle([answer,...shuffle([...new Set(others.filter(x=>String(x)!==String(answer)))]).slice(0,n-1)]);}

function sudokuSolutions(board,limit=2){
  let b=board.slice(),total=0;
  function solve(){
    if(total>=limit)return;
    let best=-1,options;
    for(let i=0;i<16;i++){
      if(b[i])continue;
      let r=Math.floor(i/4),c=i%4,used=new Set();
      for(let j=0;j<4;j++){
        used.add(b[r*4+j]);
        used.add(b[j*4+c]);
        used.add(b[(Math.floor(r/2)*2+Math.floor(j/2))*4+Math.floor(c/2)*2+j%2]);
      }
      let choices=['1','2','3','4'].filter(x=>!used.has(x));
      if(!choices.length)return;
      if(best===-1||choices.length<options.length){best=i;options=choices;}
    }
    if(best===-1){total++;return;}
    for(let x of options){b[best]=x;solve();b[best]=null;}
  }
  solve();
  return total;
}

function makeQuestion(id,age,level,theme){
  const a=AGE[age],d=a.base+level-1,k=age==='3'?2+(level>=4):clamp(3+Math.floor(d/3),3,4);
  const pool=THEMES[theme]||THEMES.animals,s=shuffle(pool),q={id,display:[],options:[],answer:null,kind:'symbols'};
  function opts(answer,others,n=k){q.answer=String(answer);q.options=uniqueChoices(String(answer),others.map(String),n);}
  function nums(n){return Array.from({length:8},(_,i)=>Math.max(0,n-3)+i);}

  switch(id){
    case 'match':
      q.prompt='Mana yang sama dengan gambar ini?';q.display=[s[0]];opts(s[0],s.slice(1));break;
    case 'odd':{
      let n=clamp(3+Math.floor(d/2),3,7);
      q.prompt='Pilih satu gambar yang berbeda.';
      q.display=shuffle([...Array(n-1).fill(s[0]),s[1]]);
      opts(s[1],[s[0]],2);break;
    }
    case 'pattern':{
      let p=d<2?[s[0],s[1]]:d<5?[s[0],s[0],s[1]]:d<7?[s[0],s[1],s[2]]:[s[0],s[1],s[1],s[2]];
      let len=p.length*2+rand(p.length);
      q.prompt='Gambar apa yang berikutnya?';
      q.display=Array.from({length:len},(_,i)=>p[i%p.length]).concat('?');
      opts(p[len%p.length],s);break;
    }
    case 'shadow':
      q.prompt='Pilih gambar yang cocok dengan bayangan gelap ini!';
      q.display=[s[0]];q.kind='shadow';opts(s[0],s.slice(1));break;
    case 'size':{
      let askBig=rand(2)===0;
      let szLabels=k===2?['Kecil','Besar']:k===3?['Kecil','Sedang','Besar']:['Sangat Kecil','Kecil','Sedang','Besar'];
      let ans=askBig?szLabels[szLabels.length-1]:szLabels[0];
      q.prompt=askBig?'Pilih '+s[0]+' yang ukurannya PALING BESAR!':'Pilih '+s[0]+' yang ukurannya PALING KECIL!';
      q.display=[s[0]];q.kind='size';q.sizeIcon=s[0];
      opts(ans,szLabels,szLabels.length);break;
    }
    case 'category':{
      let themeKeys=Object.keys(THEMES).filter(t=>t!=='shapes');
      let t1=themeKeys.includes(theme)?theme:pick(themeKeys);
      let t2=pick(themeKeys.filter(t=>t!==t1));
      let targetItem=pick(THEMES[t1]);
      let distractors=shuffle(THEMES[t2]).slice(0,k-1);
      q.prompt='Pilih gambar yang termasuk kategori '+THEME_NAMES[t1].toUpperCase()+'!';
      q.display=[];q.kind='category';
      opts(targetItem,distractors,k);break;
    }
    case 'count':{
      let n=1+rand(clamp(3+d,3,15));
      q.prompt='Ada berapa gambar?';q.display=Array(n).fill(s[0]);opts(n,nums(n));break;
    }
    case 'scan':{
      let n=clamp(8+d*2,8,26),target=2+rand(Math.min(7,n-3));
      q.prompt='Berapa banyak '+s[0]+'?';
      q.display=shuffle([...Array(target).fill(s[0]),...Array.from({length:n-target},()=>pick(s.slice(1,clamp(3+d,3,10))))]);
      opts(target,nums(target));q.kind='scan';break;
    }
    case 'memory':{
      let n=clamp(3+Math.floor(d/2),3,7),seq=s.slice(0,n),pos=rand(n);
      q.prompt='Ingat urutan gambar. Gambar ke-'+(pos+1)+' apa?';
      q.display=seq;q.kind='memory';opts(seq[pos],s);break;
    }
    case 'direction':{
      let size=d>5?4:3,loc=rand(size*size),start=loc,arrows=[];
      for(let j=0;j<clamp(2+Math.floor(d/2),2,6);j++){
        let x=loc%size,y=Math.floor(loc/size),moves=[];
        if(x>0)moves.push(['←',-1]);
        if(x<size-1)moves.push(['→',1]);
        if(y>0)moves.push(['↑',-size]);
        if(y<size-1)moves.push(['↓',size]);
        let m=pick(moves);arrows.push(m[0]);loc+=m[1];
      }
      let cells=Array.from({length:size*size},(_,i)=>String.fromCharCode(65+i));
      q.prompt='Mulai dari kotak '+cells[start]+'. Ikuti panah.';
      q.kind='direction';q.grid=cells;q.size=size;q.start=start;q.display=arrows;
      opts(cells[loc],cells);break;
    }
    case 'rotation':{
      const dirs=['⬆️','➡️','⬇️','⬅️'];
      let idx=rand(4);
      let steps=d>=4?pick([1,2,3]):pick([1,2]);
      let stepLabel=steps===1?'90° searah jarum jam':steps===2?'180° (berbalik arah)':'90° berlawanan jarum jam';
      let ans=dirs[(idx+steps)%4];
      q.prompt='Jika panah ini diputar '+stepLabel+', ke mana arahnya?';
      q.display=[dirs[idx]];q.kind='symbols';
      opts(ans,dirs,4);break;
    }
    case 'cipher':{
      let keySyms=s.slice(0,4);
      let len=d>=5?4:3;
      let codeIdxs=Array.from({length:len},()=>rand(4));
      let ans=codeIdxs.map(i=>String(i+1)).join('-');
      let keyText=keySyms.map((sym,i)=>sym+'='+(i+1)).join('  ');
      q.prompt='Kunci: '+keyText+'. Apa kode angkanya?';
      q.display=codeIdxs.map(i=>keySyms[i]);q.kind='symbols';
      let others=[];
      for(let t=0;t<20;t++) others.push(Array.from({length:len},()=>String(1+rand(4))).join('-'));
      opts(ans,others,k);break;
    }
    case 'sequence':{
      let start=rand(clamp(d*3+5,5,35))+1,step=1+rand(clamp(d,1,9)),len=clamp(3+Math.floor(d/3),3,6);
      let sign=d>4&&rand(2)?-1:1;
      if(sign<0)start+=step*len;
      q.prompt='Angka apa yang berikutnya?';
      q.display=Array.from({length:len},(_,i)=>start+sign*step*i).concat('?');
      let ans=start+sign*step*len;
      opts(ans,nums(ans).concat([ans+step,ans-step,ans+2*step]));q.kind='text';break;
    }
    case 'math':{
      let max=clamp(4+d*3,4,40),x=1+rand(max),y=1+rand(max),op=d>=5?pick(['+','−','×']):d>=2?pick(['+','−']):'+';
      if(op==='−'&&y>x)[x,y]=[y,x];
      if(op==='×'){x=2+rand(clamp(d,2,12));y=2+rand(clamp(d,2,12));}
      let ans=op==='+'?x+y:op==='−'?x-y:x*y;
      q.prompt='Pilih hasil yang benar.';q.display=[x,op,y,'=','?'];
      opts(ans,nums(ans).concat([ans+5,ans+10]));q.kind='text';break;
    }
    case 'sudoku':{
      let values=shuffle(['1','2','3','4']),rows=Array.from({length:4},(_,r)=>Array.from({length:4},(_,c)=>values[(r*2+Math.floor(r/2)+c)%4]));
      let solved=rows.flat(),board=solved.slice(),removed=[];
      for(let index of shuffle(Array.from({length:16},(_,i)=>i))){
        if(removed.length>=1+level)break;
        let val=board[index];board[index]=null;
        if(sudokuSolutions(board)===1)removed.push(index);
        else board[index]=val;
      }
      let blank=pick(removed),ans=solved[blank];
      q.prompt='Isi tanda ?. Titik adalah kotak kosong lain. Tiap baris, kolom, dan blok 2×2 berisi 1–4.';
      q.kind='sudoku';q.grid=board.map((v,i)=>i===blank?'?':v||'·');q.size=4;
      opts(ans,values,4);break;
    }
    case 'switch':{
      let n=clamp(3+Math.floor(d/2),3,7),arr=shuffle(s.slice(0,n)),rule=pick(['pertama','terakhir','tengah']);
      if(rule==='tengah'&&n%2===0)rule='terakhir';
      q.prompt='Aturan: pilih gambar '+rule+'.';q.display=arr;
      opts(arr[rule==='pertama'?0:rule==='terakhir'?n-1:Math.floor(n/2)],arr);break;
    }
    case 'mirror':{
      let n=clamp(3+Math.floor(d/3),3,5),seq=s.slice(0,n),ans=[...seq].reverse().join(' ');
      q.prompt='Pilih urutan kebalikan (dari kanan ke kiri).';q.display=seq;q.kind='mirror';
      let others=[seq.join(' ')];
      while(new Set(others).size<k-1)others.push(shuffle(seq).join(' '));
      opts(ans,others.concat([seq.slice(1).concat(seq[0]).join(' '),seq.slice(-1).concat(seq.slice(0,-1)).join(' ')]));
      if(q.options.length<k){
        for(let i=0;i<20&&q.options.length<k;i++){let v=shuffle(seq).join(' ');if(!q.options.includes(v))q.options.push(v);}
        q.options=shuffle(q.options);
      }
      break;
    }
    case 'stroop':{
      const COLORS=[{name:'MERAH',hex:'#dc2626'},{name:'BIRU',hex:'#2563eb'},{name:'HIJAU',hex:'#16a34a'},{name:'KUNING',hex:'#ca8a04'},{name:'UNGU',hex:'#9333ea'}];
      let wIdx=rand(COLORS.length);
      let cIdx=(wIdx+1+rand(COLORS.length-1))%COLORS.length;
      let askInk=d>=4?rand(2)===0:true;
      q.prompt=askInk?'Pilih WARNA TINTA kata ini (abaikan tulisannya)!':'Pilih TEKS yang tertulis (abaikan warna tintanya)!';
      q.display=[COLORS[wIdx].name];
      q.stroopColor=COLORS[cIdx].hex;
      q.kind='stroop';
      let ans=askInk?COLORS[cIdx].name:COLORS[wIdx].name;
      opts(ans,COLORS.map(c=>c.name),Math.min(4,COLORS.length));break;
    }
    default:throw Error('Unknown activity: '+id);
  }
  return q;
}

function generate({age,level,theme,activity,pages}){
  let available=ACTIVITIES.filter(a=>a.ages.includes(age));
  return Array.from({length:pages},()=>{
    let ordered=shuffle(available);
    return Array.from({length:AGE[age].cap},(_,i)=>makeQuestion(activity==='mix'?ordered[i%ordered.length].id:activity,age,level,theme));
  });
}

function generateMaze(n){
  const walls=Array.from({length:n},()=>Array.from({length:n},()=>[1,1,1,1]));
  const vis=Array.from({length:n},()=>Array(n).fill(false));
  const st=[[0,0]];vis[0][0]=true;
  const dirs=[[-1,0,0,2],[0,1,1,3],[1,0,2,0],[0,-1,3,1]];
  while(st.length){
    const [r,c]=st[st.length-1];
    const nb=dirs.map(([dr,dc,d1,d2])=>[r+dr,c+dc,d1,d2]).filter(([nr,nc])=>nr>=0&&nr<n&&nc>=0&&nc<n&&!vis[nr][nc]);
    if(nb.length){
      const [nr,nc,d1,d2]=pick(nb);
      walls[r][c][d1]=0;walls[nr][nc][d2]=0;vis[nr][nc]=true;st.push([nr,nc]);
    }else st.pop();
  }
  return {n,walls};
}

root.BrainFit={THEMES,THEME_NAMES,ACTIVITIES,AGE,makeQuestion,generate,sudokuSolutions,generateMaze};
if(typeof module!=='undefined')module.exports=root.BrainFit;
})(typeof window==='undefined'?globalThis:window);
