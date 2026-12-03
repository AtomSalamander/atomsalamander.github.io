// Palettes stay separate: force is crimson, enchantment is rose/amethyst, psychic glass is icy blue.
const red = {color:'#fc123c', core:'#fff0df', dark:'#47021b'};
const bind = {color:'#ca39fa', core:'#ffb5ec', dark:'#340c59'};
const gaze = {color:'#f045ba', core:'#f5bdff', dark:'#45126c'};
const mind = {color:'#638cff', core:'#c1ffff', dark:'#18234f'};
const blast = {fx:'volley', ...red, skin:'bloodRay', width:.15, duration:390, grow:.23, hitAt:90, delay:320};
const charge = {fx:'implode', at:'caster', ...red, radius:.66, duration:360};
const eye = {fx:'iris', at:'caster', ...gaze, tokenSize:1.20, duration:1100};
const ray = {fx:'beam', ...gaze, skin:'gazeRay', delay:330, width:.095, grow:.22, duration:810, hitAt:178};
const until = {who:'target', when:'e', n:10};

export const occultSpells = [
  {id:'eldritch-blast', name:'Мистический заряд', icon:'☄️', group:'Заклинания',
    desc:'Заговор колдуна · 1–4 багровых луча в одну или несколько целей.',
    attack:true, aim:'tok', requiresCaster:true, volley:{max:4, gap:330, range:120},
    cast:[charge,blast], castSave:[charge,{...blast,miss:true}]},
  {id:'hold-person', name:'Паралич гуманоида', icon:'⛓️', group:'Заклинания',
    desc:'Розовые звенья сходятся к аметистовой печати и сковывают цель.',
    aim:'tok', save:'Мдр', until, auraDelay:920,
    cast:[{fx:'sigil', ...bind, tokenSize:1.46, spin:-27, points:4, runes:8, duration:1250},
          {fx:'fetters', ...bind, tokenSize:1.16, delay:110, duration:1280},
          {fx:'shock', ...bind, tokenSize:1.40, rings:1, delay:780, duration:470}],
    castSave:[{fx:'sigil', ...bind, tokenSize:1.32, points:4, spin:55, duration:520},
              {fx:'debris', ...bind, radius:.95, count:8, size:.065, height:.22, delay:240, duration:570}],
    aura:[{fx:'fetters', ...bind, size:1.16, opacity:.95},
          {fx:'sigil', ...bind, size:1.34, points:4, runes:8, spin:0, opacity:.53}]},
  {id:'mind-sliver', name:'Расщепление разума', icon:'🧠', group:'Заклинания',
    desc:'Псионический заговор · узор мысли раскалывается на две смещённые половины.',
    aim:'tok', save:'Инт',
    cast:[{fx:'mindSplit', ...mind, tokenSize:1.42, duration:1170},
          {fx:'debris', ...mind, delay:430, tokenSize:1.55, count:10, size:.066, height:.60, duration:720}],
    castSave:[{fx:'shock', ...mind, tokenSize:1.22, width:.025, rings:2, duration:500}]},
];
export const paralyzingRay = {id:'beholder-paralyzing-ray', name:'Парализующий луч бехолдера', icon:'👁️', group:'Бехолдер',
  desc:'Глаз раскрывается и выпускает малиновый луч с лиловыми кольцами.',
  aim:'tok', requiresCaster:true, save:'Тел', until, auraDelay:190,
  cast:[eye,ray,{fx:'shock', ...gaze, after:'hit', tokenSize:1.38, width:.04, rings:2, duration:550}],
  castSave:[{...eye,duration:810},{...ray,duration:470,hitAt:104},
            {fx:'shock', ...gaze, after:'hit', tokenSize:1.18, rings:1, duration:430}],
  aura:[{fx:'arcs', ...gaze, radius:1.12, width:.025, count:7, rate:.77},
        {fx:'ring', ...bind, size:1.18, width:.022, dash:true, spin:-9, opacity:.70}]};
