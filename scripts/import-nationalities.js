require('dotenv').config();
const mongoose=require('mongoose');
const Player=require('../models/Player'),Team=require('../models/Team');
const data=require('./nationalities.json');
const fs=require('fs');
const key=s=>String(s||'').toLowerCase().replace(/ø/g,'o').replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
(async()=>{
 if(!process.env.MONGO_URI)throw Error('MONGO_URI ausente');
 await mongoose.connect(process.env.MONGO_URI);
 const apply=process.argv.includes('--apply'), plans=[], missing=[];
 for(const code of [...new Set(data.map(x=>x.team))]){
  const teams=await Team.find(code==='GIL'?{name:/^Gil Vicente(?: FC)?$/i}:{shortName:code}).lean();
  if(teams.length!==1){missing.push(`${code}: clube ausente ou ambiguo`);continue;}
  const docs=await Player.find({teamId:teams[0]._id}).lean();
  const rows=data.filter(x=>x.team===code);let n=0;
  for(const row of rows){const hits=docs.filter(p=>key(p.name)===key(row.name));if(hits.length!==1){missing.push(`${code}: ${row.name} - nome ausente ou ambiguo`);continue;}
   const doc=hits[0];if(doc.nationality){if(doc.nationality!==row.nationality)missing.push(`${code}: ${row.name} - nacionalidade existente preservada`);continue;}
   plans.push({_id:doc._id,name:doc.name,team:code,nationality:row.nationality});n++;
  }
  for(const doc of docs)if(!doc.nationality&&!rows.some(r=>key(r.name)===key(doc.name)))missing.push(`${code}: ${doc.name} - sem dados`);
  console.log(`${code}: ${n} nacionalidades a preencher`);
 }
 fs.writeFileSync('Nacionalidades_em_falta.txt',missing.join('\n'),'utf8');
 console.log(`${plans.length} a preencher; ${missing.length} avisos. ${apply?'APLICAR':'SIMULACAO'}`);
 if(apply){const stamp=new Date().toISOString().replace(/[:.]/g,'-');fs.writeFileSync(`backup-nacionalidades-${stamp}.json`,JSON.stringify(plans,null,2));for(const p of plans)await Player.updateOne({_id:p._id,$or:[{nationality:{$exists:false}},{nationality:''},{nationality:null}]},{$set:{nationality:p.nationality}},{runValidators:true});}
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>mongoose.disconnect());
