// Партитура барда. Палитры общие для полёта, финала и длительного знака.
const rose = { color:'#ff1462', core:'#fff1df', dark:'#310224' };
const violet = { color:'#9632ff', core:'#dedaff', dark:'#100522' };
const gold = { color:'#ffad21', core:'#ffffc2', dark:'#47200b' };
const sea = { color:'#18e9bd', core:'#f6ffdf', dark:'#063637' };
const sky = { color:'#51cbff', core:'#fffce1', dark:'#15244a' };
const opal = { color:'#a672ff', core:'#a7fffb', dark:'#190c46' };
const minute = {who:'caster',when:'s',n:10};
const manual = {who:'target',when:'x'};
const voice = (skin,final,palette,duration,saved=false) => [
  {fx:'bardFlight',skin,...palette},
  {fx:saved?'bardDeflect':final,...palette,after:'hit',duration:saved?550:duration,tokenSize:saved?1.54:2.05}
];
export const bard = [
  { id:'vicious-mockery', name:'Злая насмешка', icon:'🎭', requiresCaster:true, aim:'tok', save:'Мдр',
    desc:'Заговор · Резкий аккорд и оскал. При успехе струны лопаются.',
    cast:voice('taunt','bardGrin',rose,920),castSave:voice('taunt','bardGrin',rose,920,true) },
  { id:'dissonant-whispers', name:'Диссонирующий шёпот', icon:'🌘', requiresCaster:true, aim:'tok', save:'Мдр',
    desc:'1 круг · Хор теней. Перемещение цели вручную.',
    cast:voice('whisper','bardChoir',violet,1480),castSave:voice('whisper','bardChoir',violet,1480,true) },
  { id:'longstrider', name:'Скороход', icon:'🪽', aim:'tok', pick:{max:1,upcast:{base:1,top:9,per:1}},
    desc:'1 круг · Крылья у ног. По одной цели за уровень ячейки.',
    cast:[{fx:'bardGale',...sky,tokenSize:2.1,duration:1060}], auraDelay:450,
    aura:[{fx:'bardWings',...sky}], until:manual },
  { id:'lesser-restoration', name:'Малое восстановление', icon:'💧', aim:'tok',
    desc:'2 круг · Очищение. Сними нужное состояние вручную.',
    cast:[{fx:'bardPurify',...sea,tokenSize:2.1,duration:1540}] },
  { id:'mirror-image', name:'Отражения', icon:'🪞', self:true,
    desc:'2 круг · Три копии. Кнопка «−1» в активных эффектах разбивает одну.',
    cast:[{fx:'bardGlass',...opal,tokenSize:2.2,duration:960}],
    aura:[{fx:'bardMirrors',...opal}],until:minute },
  { id:'hypnotic-pattern', name:'Гипнотический узор', icon:'🌀',
    desc:'3 круг · Квадрат 30 фт. После каста отметь проваливших спасбросок Мдр и нажми Enter.',
    area:{shape:'square',side:30,range:120,resolveSaves:true},
    cast:[{fx:'bardRose',at:'point',...opal,duration:2880}],
    aura:[{fx:'bardTrance',...opal}],until:minute },
  { id:'bardic-inspiration', name:'Вдохновение барда', icon:'🎶', requiresCaster:true,aim:'tok',
    desc:'Умение · Золотая нота остаётся до снятия. После траты нажми ✕.',
    cast:voice('music','bardLyre',gold,1260),auraDelay:540,
    aura:[{fx:'bardNote',...gold}],until:manual }
].map(a=>({...a,group:'Бард', compactAim:true}));

// Один знак каждого вида на существе. Повторное применение обновляет срок и число копий.
export function addEffects(s, list) {
  for (const e of list) {
    if (bard.some(a=>a.id===e.a && a.aura)) {
      s.e=s.e.filter(x=>x.a!==e.a || x.tok!==e.tok);
      if (e.a==='mirror-image') e.copies=3;
    }
    s.e.push(e);
  }
  return s;
}
export function breakMirror(s,id) {
  const x=s.e.find(e=>e.id===id && e.a==='mirror-image');
  if (!x) return null;
  if ((x.copies??3)<=1) s.e=s.e.filter(e=>e!==x);
  else x.copies=(x.copies??3)-1;
  return s;
}
