/* =========================================================
   SUENA MICROCENTRO — Consola con pantallita de preview
   VOLUMEN VIDEO  = perilla "VOLUMEN VIDEO"
   SONIDO AMBIENTE = perilla "SONIDO AMBIENTE"
========================================================= */

/* ===== Intro → App / Volver ===== */
document.addEventListener('DOMContentLoaded', () => {
  const intro   = document.getElementById('intro');
  const app     = document.getElementById('app');
  const goApp   = document.getElementById('goApp');
  const back    = document.getElementById('goIntro');
  const hotspot = document.getElementById('goHotspot'); // opcional

  function showApp(){
    if (!intro || !app) return;
    intro.classList.add('fade');
    app.style.display = 'block';
    try{ ajustarEscala && ajustarEscala(); }catch(e){}
  }
  function showIntro(){
    if (!intro || !app) return;
    intro.classList.remove('fade');
    app.style.display = 'none';
  }

  ['click','touchstart'].forEach(evt=>{
    goApp   && goApp.addEventListener(evt, e=>{ e.preventDefault(); showApp(); }, {passive:false});
    hotspot && hotspot.addEventListener(evt, e=>{ e.preventDefault(); showApp(); }, {passive:false});
    back    && back.addEventListener(evt, e=>{ e.preventDefault(); showIntro(); }, {passive:false});
  });

  window.addEventListener('keydown', (e)=>{
    if(e.key==='ArrowRight' || e.key==='Enter' || e.key===' '){
      if(intro && getComputedStyle(intro).visibility!=='hidden'){
        e.preventDefault(); showApp();
      }
    }
  });
});

/* =========================================================
   ESTADO GLOBAL
========================================================= */
const state = {
  master: 0.85,   // volumen del VIDEO
  cross:  0.0,    // 0 = sin ambiente, 1 = ambiente MUY fuerte
  sector: 'Corrientes',
  rate: 1,
  videoQueue: [],
  currentVideoIndex: -1
};

/* =========================================================
   DATA GENÉRICA (fallback)
========================================================= */

const DB_VALUES = [72, 74, 76, 78];

const DATASETS = [
  { autos: 60,  peatones: 55,  velocidad: "20 km/h", freq: "310 Hz" },
  { autos: 70,  peatones: 62,  velocidad: "22 km/h", freq: "300 Hz" },
  { autos: 55,  peatones: 50,  velocidad: "18 km/h", freq: "320 Hz" },
  { autos: 80,  peatones: 70,  velocidad: "25 km/h", freq: "295 Hz" },
  { autos: 50,  peatones: 45,  velocidad: "17 km/h", freq: "330 Hz" },
  { autos: 65,  peatones: 58,  velocidad: "21 km/h", freq: "305 Hz" }
];

/* =========================================================
   DATA REAL POR ESQUINA / SECTOR
========================================================= */

const REAL_DATA = {
  "Corrientes": [
    {
      calle: "Av. 9 de Julio & Av. Corrientes (Obelisco)",
      db: 76,
      autos: 110,
      peatones: 60,
      velocidad: "20 km/h (prom.)",
      freq: "300–350 Hz"
    },
    {
      calle: "Av. Corrientes",
      db: 72,
      autos: 60,
      peatones: 55,
      velocidad: "18 km/h (prom.)",
      freq: "280–330 Hz"
    },
    {
      calle: "Av. Corrientes & Esmeralda",
      db: 73,
      autos: 80,
      peatones: 70,
      velocidad: "22 km/h (prom.)",
      freq: "300–340 Hz"
    },
    {
      calle: "Av. Corrientes & Uruguay",
      db: 71,
      autos: 55,
      peatones: 75,
      velocidad: "18 km/h (prom.)",
      freq: "280–320 Hz"
    }
  ],

  "9 de Julio": [
    {
      calle: "Av. 9 de Julio & Lavalle",
      db: 78,
      autos: 100,
      peatones: 55,
      velocidad: "25 km/h (prom.)",
      freq: "290–340 Hz"
    },
    {
      calle: "Av. 9 de Julio & Av. Corrientes (Obelisco)",
      db: 80,
      autos: 115,
      peatones: 65,
      velocidad: "22 km/h (prom.)",
      freq: "300–360 Hz"
    }
  ],

  "Florida": [
    {
      calle: "Florida & Lavalle",
      db: 68,
      autos: 0,
      peatones: 130,
      velocidad: "0 km/h",
      freq: "500–2000 Hz"
    },
    {
      calle: "Florida & Córdoba",
      db: 72,
      autos: 70,
      peatones: 80,
      velocidad: "25 km/h",
      freq: "300–400 Hz"
    }
  ],

  "Alem": [
    {
      calle: "Av. Leandro N. Alem & Av. Córdoba",
      db: 78,
      autos: 85,
      peatones: 30,
      velocidad: "30 km/h (prom.)",
      freq: "250–400 Hz"
    },
    {
      calle: "Av. Leandro N. Alem & Av. Córdoba",
      db: 78,
      autos: 85,
      peatones: 30,
      velocidad: "30 km/h (prom.)",
      freq: "250–400 Hz"
    },
    {
      calle: "Av. Leandro N. Alem & Paraguay",
      db: 77,
      autos: 80,
      peatones: 35,
      velocidad: "28 km/h (prom.)",
      freq: "260–420 Hz"
    }
  ]
};

function calcularNivelDaño(db){
  return "ALTO";
}

/* =========================================================
   SECTORES
========================================================= */

const SECTORES = [
  {id:'Corrientes'},
  {id:'9 de Julio'},
  {id:'Florida'},
  {id:'Alem'}
];

const secWrap = document.getElementById('sectors');

const sectorData = {};
SECTORES.forEach(s => {
  sectorData[s.id] = { videoQueue: [], currentVideoIndex: -1 };
});

function useSector(id){
  if (!sectorData[id]) {
    sectorData[id] = { videoQueue: [], currentVideoIndex: -1 };
  }
  state.videoQueue = sectorData[id].videoQueue;
  state.currentVideoIndex = sectorData[id].currentVideoIndex;
}

function setSector(id, el){
  if (secWrap) {
    [...secWrap.children].forEach(c=>c.classList.remove('active'));
    if (el) el.classList.add('active');
  }
  state.sector = id;
  useSector(id);
  renderVideoQueue();
  updateInfoBox();
}

if (secWrap){
  SECTORES.forEach((s)=>{
    const el = document.createElement('div');
    el.className = 'sector' + (s.id === state.sector ? ' active' : '');
    el.innerHTML = `${s.id} <span class="dot"></span>`;
    el.addEventListener('click', () => setSector(s.id, el));
    secWrap.appendChild(el);
  });
  useSector(state.sector);
}

/* =========================================================
   THUMBNAIL GENERATOR
========================================================= */
function generarThumbnail(url){
  return new Promise(resolve=>{
    const video=document.createElement('video');
    video.src=url;
    video.muted=true;
    video.playsInline=true;
    video.onerror=()=>resolve(null);

    video.onloadeddata=()=>{
      try{
        const t=Math.min(0.1,(video.duration||1)/2);
        video.currentTime=t;
      }catch(e){
        resolve(null);
      }
    };
    video.onseeked=()=>{
      try{
        const canvas=document.createElement('canvas');
        const vw=video.videoWidth||320;
        const vh=video.videoHeight||180;
        const ratio=vw/vh;
        canvas.width=200;
        canvas.height=Math.round(canvas.width/ratio);
        const ctx=canvas.getContext('2d');
        ctx.drawImage(video,0,0,canvas.width,canvas.height);
        resolve(canvas.toDataURL('image/png'));
      }catch(e){
        resolve(null);
      }
    };
  });
}

/* =========================================================
   VIDEO + COLA
========================================================= */
const vid          = document.getElementById('vid');
const videoGridEl  = document.getElementById('videoQueue');
const queueDrop    = document.querySelector('.queue-drop');
const videoInfoBox = document.getElementById('videoInfo');

/* ⭐ AUDIO DE AMBIENTE ⭐ */
const ambiente = document.getElementById('ambiente');
if (ambiente) {
  ambiente.volume = 0;   // arranca apagado
  ambiente.loop   = true;
  ambiente.muted  = false;
}

if (vid) vid.volume = state.master;

/* =========================================================
   dB DISPLAY GRANDE
========================================================= */
function updateDbDisplay(dbValue){
  const wrap=document.querySelector('.db-big-wrap');
  const el=document.getElementById('filtro-db');
  if(!wrap||!el)return;

  if(dbValue==null){
    wrap.style.display='none';
    el.innerHTML='';
  }else{
    wrap.style.display='block';
    el.innerHTML=`${dbValue}<span class="unit">dB</span>`;
  }
}

/* =========================================================
   CUADRADO DE INFO
========================================================= */
function updateInfoBox(){
  if(!videoInfoBox)return;

  const i=state.currentVideoIndex;
  if(i===-1||!state.videoQueue[i]){
    videoInfoBox.classList.remove('visible');
    videoInfoBox.innerHTML='';
    updateDbDisplay(null);
    return;
  }

  const v=state.videoQueue[i];
  const dbValue=v.db || 80;

  videoInfoBox.innerHTML=`
    <div class="video-info-row">
      <span class="video-db">
        ${dbValue}<span class="video-db-unit"> dB</span>
      </span>
      <span class="video-location">${v.calle}</span>
    </div>
    <div class="video-info-text data-lines">
      ${v.texto}
    </div>
  `;

  videoInfoBox.classList.add('visible');
  updateDbDisplay(dbValue);
}

/* =========================================================
   SONIDO AMBIENTE CONTROLADO POR PERILLA
========================================================= */

let playing = false; // true cuando el VIDEO está en play

/**
 * El valor "cross" (0–1) controla SOLO el ambiente.
 * El video NO se toca acá.
 */
function updateCrossEffect(v){
  state.cross = v;

  if (!ambiente) return;

  // curva agresiva para que se note MUCHO arriba
  let shaped = Math.pow(v, 0.4) * 3.0;  // 3.0 = empuja más fuerte
  if (shaped > 1) shaped = 1;

  ambiente.volume = shaped;

  if (playing && shaped > 0){
    if (ambiente.paused){
      ambiente.currentTime = 0;       // arranca desde el inicio
      ambiente.play().catch(()=>{});
    }
  } else {
    if (!ambiente.paused){
      ambiente.pause();
    }
  }
}

/* =========================================================
   DRAG & DROP
========================================================= */
['dragover','drop'].forEach(evt=>window.addEventListener(evt,e=>e.preventDefault()));

if(queueDrop){
  queueDrop.addEventListener('dragover', e=>{
    e.preventDefault();
    queueDrop.classList.add('dragover');
  });
  queueDrop.addEventListener('dragleave', ()=>queueDrop.classList.remove('dragover'));

  queueDrop.addEventListener('drop', async e=>{
    e.preventDefault();
    queueDrop.classList.remove('dragover');

    const files=[...e.dataTransfer.files].filter(f=>f.type.startsWith('video/'));
    if(!files.length)return;

    for(const f of files){
      const url=URL.createObjectURL(f);
      let thumb=null;
      try{ thumb=await generarThumbnail(url);}catch{}

      const idx=state.videoQueue.length;

      let db, calle, data;
      const realSectorData = REAL_DATA[state.sector];

      if(realSectorData && realSectorData[idx]){
        const clip = realSectorData[idx];
        db    = clip.db;
        calle = clip.calle;
        data  = {
          autos:     clip.autos,
          peatones:  clip.peatones,
          velocidad: clip.velocidad,
          freq:      clip.freq
        };
      }else{
        db = DB_VALUES[idx % DB_VALUES.length];

        const callesCorrientes = ["Corrientes & Esmeralda", "Corrientes & Suipacha"];
        const calles9deJulio   = ["9 de Julio & Tucumán", "9 de Julio & Lavalle"];
        const callesFlorida    = ["Florida & Lavalle", "Florida & Corrientes"];
        const callesAlem       = ["Leandro N. Alem & Córdoba", "Leandro N. Alem & Paraguay"];

        switch(state.sector){
          case 'Corrientes': calle = callesCorrientes[idx%2]; break;
          case '9 de Julio': calle = calles9deJulio[idx%2];   break;
          case 'Florida':    calle = callesFlorida[idx%2];    break;
          case 'Alem':       calle = callesAlem[idx%2];       break;
          default:           calle = state.sector;
        }

        data = DATASETS[idx % DATASETS.length];
      }

      const nivelD=calcularNivelDaño(db);

      const texto=`
        <div class="datablock">
          <div><span class="label">DB:</span> ${db} dB</div>
          <div><span class="label">Calles:</span> ${calle}</div>
          <div><span class="label">Nivel de daño:</span> ${nivelD}</div>
          <div><span class="label">Cant. autos (x min):</span> ${data.autos}</div>
          <div><span class="label">Cant. peatones (x min):</span> ${data.peatones}</div>
          <div><span class="label">Velocidad prom.:</span> ${data.velocidad}</div>
          <div><span class="label">Frecuencia dominante:</span> ${data.freq}</div>
        </div>
      `;

      state.videoQueue.push({
        name: f.name,
        url,
        thumb,
        texto,
        db,
        calle
      });
    }

    renderVideoQueue();

    if(state.currentVideoIndex===-1 && state.videoQueue.length>0){
      loadVideoFromQueue(0);
      if(vid){
        vid.play();
        playing = true;
        setPlayButton(true);
        updateCrossEffect(state.cross);
      }
    }
  });
}

/* =========================================================
   RENDER COLA
========================================================= */
function setPlayButton(isPlaying){
  const playBtn=document.getElementById('play');
  if(playBtn) playBtn.textContent=isPlaying?'❚❚ PAUSE':'▶︎ PLAY';
}

function renderVideoQueue(){
  if(!videoGridEl)return;

  const desired=Math.max(state.videoQueue.length+4,20);
  videoGridEl.innerHTML='';

  for(let i=0;i<desired;i++){
    const li=document.createElement('li');
    li.className='slot empty';
    li.innerHTML='<span>+</span>';
    videoGridEl.appendChild(li);
  }

  state.videoQueue.forEach((v,i)=>{
    const slot=videoGridEl.children[i];
    slot.classList.remove('empty');
    slot.innerHTML='';

    if(v.thumb){
      const img=document.createElement('img');
      img.src=v.thumb;
      img.alt=v.name;
      img.style.width='100%';
      img.style.height='100%';
      img.style.objectFit='cover';
      img.style.borderRadius='4px';
      slot.appendChild(img);
    }else{
      const name=document.createElement('div');
      name.className='slot-name';
      name.textContent=v.name;
      slot.appendChild(name);
    }

    const meta=document.createElement('div');
    meta.className='slot-meta';
    meta.textContent=`#${i+1}`;
    slot.appendChild(meta);

    const remove=document.createElement('button');
    remove.className='slot-remove';
    remove.textContent='×';
    remove.addEventListener('click', e=>{
      e.stopPropagation();
      removeVideoFromQueue(i);
    });
    slot.appendChild(remove);

    if(i===state.currentVideoIndex) slot.classList.add('current');

    slot.addEventListener('click', ()=>{
      if(i!==state.currentVideoIndex){
        loadVideoFromQueue(i);
        if(vid){
          vid.play();
          playing = true;
          setPlayButton(true);
          updateCrossEffect(state.cross);
        }
      }
    });
  });
}

function loadVideoFromQueue(index){
  if(!vid)return;

  if(index>=0 && index<state.videoQueue.length){
    state.currentVideoIndex=index;
    if(sectorData[state.sector])
      sectorData[state.sector].currentVideoIndex=index;

    vid.src=state.videoQueue[index].url;
    vid.currentTime=0;
    vid.playbackRate=state.rate;
    vid.volume=state.master;

    renderVideoQueue();
    updateInfoBox();
  }else{
    vid.removeAttribute('src');
    state.currentVideoIndex=-1;
    if(sectorData[state.sector])
      sectorData[state.sector].currentVideoIndex=-1;
    renderVideoQueue();
    updateInfoBox();
  }
}

function removeVideoFromQueue(index){
  if(index<0||index>=state.videoQueue.length)return;

  try{ URL.revokeObjectURL(state.videoQueue[index].url);}catch{}
  state.videoQueue.splice(index,1);

  if(index===state.currentVideoIndex){
    const next=state.videoQueue.length?0:-1;
    state.currentVideoIndex=next;
    if(sectorData[state.sector])
      sectorData[state.sector].currentVideoIndex=next;

    if(next===-1){
      if(vid){
        vid.removeAttribute('src');
        vid.pause();
      }
      if(ambiente && !ambiente.paused) ambiente.pause();
      playing=false;
      setPlayButton(false);
    }else{
      loadVideoFromQueue(next);
      return;
    }
  }else if(index<state.currentVideoIndex){
    state.currentVideoIndex--;
    if(sectorData[state.sector])
      sectorData[state.sector].currentVideoIndex=state.currentVideoIndex;
  }

  renderVideoQueue();
  updateInfoBox();
}

window.addEventListener('load', renderVideoQueue);

/* =========================================================
   CONTROLES PLAYBACK
========================================================= */
const scrub      = document.getElementById('scrub');
const tempo      = document.getElementById('tempo');
const muteBtn    = document.getElementById('muteAll');
const fullBtn    = document.getElementById('fullscreen');
const screenFrame= document.querySelector('.screen-frame');

document.getElementById('play')?.addEventListener('click',()=>{
  if(!vid || state.currentVideoIndex===-1)return;

  playing = !playing;
  if(playing){
    vid.play();
  } else {
    vid.pause();
  }
  setPlayButton(playing);
  updateCrossEffect(state.cross);  // sincroniza ambiente
});

document.getElementById('slow')?.addEventListener('click',()=>{
  state.rate=Math.max(.5,+(state.rate-.25).toFixed(2));
  if(vid) vid.playbackRate=state.rate;
  if(tempo) tempo.textContent=state.rate+'×';
});

document.getElementById('fast')?.addEventListener('click',()=>{
  state.rate=Math.min(2,+(state.rate+.25).toFixed(2));
  if(vid) vid.playbackRate=state.rate;
  if(tempo) tempo.textContent=state.rate+'×';
});

document.getElementById('jogB')?.addEventListener('click',()=>{
  if(!vid)return;
  vid.currentTime=Math.max(0,vid.currentTime-1);
});

document.getElementById('jogF')?.addEventListener('click',()=>{
  if(!vid)return;
  vid.currentTime=Math.min(vid.duration||9999,vid.currentTime+1);
});

/* MUTE */
if(muteBtn){
  let isMuted=false;
  muteBtn.textContent='MUTE';
  muteBtn.addEventListener('click',()=>{
    isMuted=!isMuted;
    if(vid) vid.muted=isMuted;
    if(ambiente) ambiente.muted=isMuted;
    muteBtn.textContent=isMuted?'UNMUTE':'MUTE';
  });
}

/* FULLSCREEN */
if(fullBtn && screenFrame){
  fullBtn.addEventListener('click',()=>{
    if(!document.fullscreenElement)
      screenFrame.requestFullscreen?.();
    else
      document.exitFullscreen?.();
  });
}

/* SCRUB */
if(scrub){
  scrub.oninput=()=>{
    if(!vid?.duration)return;
    vid.currentTime=(scrub.value/1000)*vid.duration;
  };
}
if(vid){
  vid.ontimeupdate=()=>{
    if(vid.duration && scrub){
      scrub.value=Math.floor(1000*(vid.currentTime/vid.duration));
    }
  };
}

/* =========================================================
   KNOBS
========================================================= */
function attachKnob(el,key,initVal){
  if(!el)return;

  let v=initVal;
  let dragging=false,startY=0,startV=initVal;
  const face=el.querySelector('.face');

  const set=nv=>{
    v=Math.max(0,Math.min(1,nv));
    const deg=(v*270-135);
    el.style.setProperty('--rot',deg+'deg');
    if(face) face.style.transform=`rotate(${deg}deg)`;

    const kv=document.getElementById(`k-${key}`);
    if(kv) kv.textContent=v.toFixed(2);

    state[key]=v;

    if(key==='master'){
      if(vid && !vid.muted) vid.volume=v;
    }
    if(key==='cross'){
      updateCrossEffect(v);
    }
  };

  set(v);

  const onDown=e=>{
    dragging=true;
    startY=(e.touches?e.touches[0].clientY:e.clientY);
    startV=v;
    e.preventDefault();
  };

  const onMove=e=>{
    if(!dragging)return;
    const y=(e.touches?e.touches[0].clientY:e.clientY);
    const dy=startY-y;
    set(startV+dy/320);
  };

  const onUp=()=>dragging=false;

  el.addEventListener('mousedown',onDown);
  el.addEventListener('touchstart',onDown,{passive:false});
  window.addEventListener('mousemove',onMove);
  window.addEventListener('touchmove',onMove,{passive:false});
  window.addEventListener('mouseup',onUp);
  window.addEventListener('touchend',onUp);
}

/* master = volumen video */
attachKnob(
  document.querySelector('.knob[data-map="master"]'),
  'master',
  state.master
);

/* amb = controla "cross" = volumen del ambiente */
attachKnob(
  document.querySelector('.knob[data-map="amb"]'),
  'cross',
  state.cross
);

/* =========================================================
   DESCARGAR SINFONIA
========================================================= */
document.getElementById('download')?.addEventListener('click',()=>{
  const payload={
    sector:state.sector,
    master:state.master,
    cross:state.cross,
    rate:state.rate,
    time:vid?.currentTime || 0,
    videoQueue:state.videoQueue.map(v=>v.name),
    currentVideo:state.currentVideoIndex
  };

  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='suena-sinfonia.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
});

/* =========================================================
   ESCALA DEL CHASIS
========================================================= */
function ajustarEscala(){
  const wrap=document.querySelector('.wrap');
  if(!wrap)return;

  const h=window.innerHeight;
  const w=window.innerWidth;

  const scaleY=h/(wrap.offsetHeight+40);
  const scaleX=w/(wrap.offsetWidth+40);

  const scale=Math.min(scaleX,scaleY);

  if(scale<1){
    wrap.style.transform=`scale(${scale})`;
    wrap.style.transformOrigin='top center';
  }else{
    wrap.style.transform='none';
  }
}

window.addEventListener('resize',ajustarEscala);
window.addEventListener('load',ajustarEscala);
