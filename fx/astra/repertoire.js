// One transient per event site, and at most one moving surface for a travelling spell.
// Timing of every interaction still comes from the catalogue. The optional fourth
// column is the instant (ms after this surface opens) when its central figure blooms.
const scores={
 'niala-name-theft':['script',1.22,2100,260,'lettersLost'],
 'justiciar-shadow-net':['snare',1.12,1570,390,'webbed'],
 'justiciar-net-pull':['reel',1.09,1030,210],
 'guurdezh-swing-watch':['chronos',1.58,2250,1170,'trance'],
 'laara-pain-suppression':['shelter',1.44,1900,650,'sanctuary'],
 'laara-word-shield':['bastion',1.47,1760,550,'scripture'],
 'laara-redemption-harm':['sentence',1.28,1590,50],
 'laara-redemption-heal':['grace',1.28,1810,60],
 'laara-dark-void':['abyss',1.86,1850,350,'umbra'],
 'laara-command':['decree',1.18,1460,90,'crown'],
 'laara-mind-blast':['delirium',1.42,1290,25],
 'laara-silence':['hush',4,1760,800],
 firebolt:['cinder',1.16,1510,40],
 heal:['lotus',1.37,2100,260],
 curse:['thorn',1.36,2200,740,'hexed'],
 stun:['daze',1.23,1120,40,'dazed'],
 shield:['aegis',1.19,1460,220,'faith'],
 'boss-dusk':['eclipse',1.89,2170,130,'night'],
 'eldritch-blast':['volley'],
 'hold-person':['prison',1.14,1550,770,'bound'],
 'mind-sliver':['fracture',1.22,1210,430],
 'chromatic-spear':['spectrum',1.55,1810,75],
 'sorcerous-burst':['surge',1.24,1470,40],
 'dragons-breath':['scales',.91,1260,50],
 'dragons-breath-buff':['wyrm',1.23,1660,280,'dragon'],
 'bow-shot':['splinter',.65,720,24],
 darkness:['singularity',3,1910,610],
 'mage-armor':['lattice',1.54,2180,1250,'arcane'],
 'armor-of-richter':['geode',1.55,1850,750,'basalt'],
 'shield-spell':['parry',.92,620,64,'screen'],
 bless:['halo',1.26,1900,100,'blessed'],
 'sacred-flame':['seraph',1.27,1610,45],
 'shadow-step':['veil',1.33,1280,260,'ring'],
 'beholder-paralyzing-ray':['petrify',1.09,1280,70,'paralysis'],
 'rolen-resonance':['concord',1.96,1940,440,'current'],
 'rolen-seam':['breach',1.82,1800,90],
 'rolen-awakening':['ascend',2.24,2370,920,'pinions'],
 'lens-shard':['beacon',2.21,2000,700,'lighthouse']
};
export const repertoire=Object.keys(scores);
const moving=new Set(['beam','bolt','seam','volley','eldritchCharge','watch','threads','projectile','letters','cone','pillar','gloom','spearAcid','acidSpray']);
const preludes={
 'niala-name-theft':'consume','justiciar-shadow-net':'knot','justiciar-net-pull':'knot',
 'laara-pain-suppression':'votive','laara-word-shield':'votive','laara-redemption-harm':'votive',
 'laara-redemption-heal':'votive','laara-dark-void':'knot','laara-command':'votive',
 'laara-mind-blast':'psyche','sorcerous-burst':'spark','dragons-breath':'fang',
 bless:'votive','shadow-step':'vanish','beholder-paralyzing-ray':'beholder','rolen-seam':'riftSeed'
};
const accents={
 'guurdezh-swing-watch':['#30ead2','#fff2a1','#190936'],
 'shield':['#ffac29','#ffffe1','#572721'],heal:['#1de6ab','#fffcc1','#083b41'],
 'laara-redemption-heal':['#ffba3a','#fffbea','#713897'],
 'laara-dark-void':['#8b43ff','#f2dfff','#080312'],
 'boss-dusk':['#9163ff','#ffc1ed','#080315'],'niala-name-theft':['#a865ff','#f6e2ff','#130624'],
 'lens-shard':['#ff9022','#fffae5','#512111'],'shadow-step':['#9773cc','#f6ebff','#0c0815'],
 'mage-armor':['#579aff','#dcffff','#081838'],'rolen-awakening':['#21cfff','#edffff','#060719'],
 'rolen-seam':['#32ceff','#f0ffff','#0c0b21'],'rolen-resonance':['#1aceff','#ebffff','#0f1729'],
 'armor-of-richter':['#d88943','#ffe1a0','#241f2b']
};
function tones(id,source){
 const a=accents[id];
 return a?{color:a[0],core:a[1],dark:a[2]}:{color:source.color,core:source.core,dark:source.dark};
}
export function arrange(A,classic){
 const id=A.id,s=scores[id];
 if(classic||!s)return A.cast||[];
 const [signature,base,duration,peak]=s;
 const saved=A.cast===A.castSave,steps=[],seen=new Set();
 const charge=preludes[id];
 for(const st of A.cast){
  const at=st.at||'targets';
  if(moving.has(st.fx)){steps.push({...st,edition:true});continue;}
  // Keep the moment of contact of the sky discharge independent of the first impact.
  if(seen.has(at))continue;
  seen.add(at);
  const pre=at==='caster'&&charge;
  const site=(kind,radius,ms,flash,extra={})=>steps.push({
   fx:'figure',kind,radius,duration:ms,flash,at,after:st.after,delay:st.delay,stagger:st.stagger,
   ...tones(id,st),edition:true,...extra});
  if(pre){
   if(id==='shadow-step')site('vanish',1.33,970,370);
   else if(id==='beholder-paralyzing-ray')site('beholder',1.01,1190,330);
   else if(id==='niala-name-theft')site(charge,1.10,1440,700);
   else site(charge,st.radius||.76,1050,300,charge==='votive'?{color:'#ffbe4a',core:'#fff6ca'}:{});
   continue;
  }
  if(id==='laara-dark-void'&&at==='targets'){site('devour',.85,1160,65);continue;}
  if(id==='rolen-seam'&&at==='targets'){site('fissure',.94,1250,55);continue;}
  if(id==='dragons-breath'&&at==='point')continue;
  if(id==='sacred-flame'&&st.fx==='sigil'){
   site('votive',.87,1040,480);
   if(!saved)seen.delete(at);
   continue;
  }
  if(saved&&id!=='laara-dark-void'){
   site(at==='miss'?(id==='bow-shot'?'splinter':'glance'):'resist',Math.min(1,base*.76),820,75,{saved:true});continue;
  }
  const field=id==='laara-silence'||id==='darkness';
  const size=field?A.area.radius/5:id==='laara-dark-void'&&saved?1.52:base;
  const ink=id==='laara-redemption-harm'||id==='sorcerous-burst'||id==='dragons-breath'||id==='dragons-breath-buff'?A.cast.find(q=>q.fx==='cone'||q.fx==='projectile'||q.fx==='bolt')||st:st;
  site(signature,size,duration,peak,{...tones(id,ink),field,fit:/^(snare|reel|prison|parry|petrify|lattice|geode|aegis|bastion|shelter)$/.test(signature)});
 }
 return steps;
}
export function regalia(parts,id,classic){
 const kind=scores[id]?.[4];if(classic||!kind||!parts?.length)return parts;
 const source=parts.find(x=>x.fx!=='glow')||parts[0];
 const art={fx:'regalia',kind,delay:kind==='trance'?.35:0,...tones(id,source),edition:true};
 // Shadow-step keeps its two depth planes on either side of the token.
 if(id==='shadow-step')return parts.map(x=>x.fx==='ring'?{...art,size:x.size}:{...x,edition:true});
 return [art];
}
