require('dotenv').config();
const mongoose = require('mongoose');
const Team = require('../models/Team');
const Player = require('../models/Player');
const data = require('./premier-dados.json');
const fs = require('fs'); const path = require('path');
const key = s => String(s||'').toLowerCase().replace(/ø/g,'o').replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const aliases = {CHE:{'João Pedro':['Pedro Joao'],'Emanuel Emegha':['Emmanuel Emegha']},LIV:{'Alisson Becker':['Alisson'],'Joseph Gomez':['Joe Gomez']},MCI:{'Vitor Reis':['Reis Vitor'],'Nico O’Reilly':['Nico O Reilly']},MUN:{'Andrey Santos':['Santos Andrey']},TOT:{'Jan Paul van Hecke':['Paul van Hecke Jan']}};
const apply = process.argv.includes('--apply');
const selected = process.argv.find(a=>a.startsWith('--team='))?.split('=')[1];
(async()=>{
 if(selected && !data[selected]) throw Error('Equipa invalida');
 if(!process.env.MONGO_URI) throw Error('MONGO_URI ausente no .env');
 await mongoose.connect(process.env.MONGO_URI);
 const plans=[];
 for(const [code,info] of Object.entries(data)){
  if(selected && code!==selected)continue;
  const team=await Team.findOne({shortName:code}); if(!team)throw Error('Equipa ausente: '+code);
  const old=await Player.find({teamId:team._id}); const used=new Set(); const items=[];
  for(const p of info.players){
   if(p.photoUrl)for(const url of [p.photoUrl,p.photoUrl.replace(/\.png$/,'-face.png')]) if(!fs.existsSync(path.join(__dirname,'..','public',url.replace(/^\//,''))))throw Error('Foto ausente: '+url);
   const names=new Set([p.name,...(aliases[code]?.[p.name]||[])].map(key));
   const matches=old.filter(o=>names.has(key(o.name))); if(matches.length>1)throw Error('Duplicado: '+code+' '+p.name);
   const doc=matches[0]; if(doc){if(used.has(String(doc._id)))throw Error('Correspondencia repetida: '+p.name);used.add(String(doc._id));}
   const update={...p}; if(!p.photoUrl && doc?.photoUrl)delete update.photoUrl;
   if(doc)delete update.name; // Preserve names used by existing match events.
   const check=new Player({...update,name:p.name,teamId:team._id}); await check.validate();
   items.push({doc,update});
  }
  const extra=old.filter(o=>!used.has(String(o._id))); console.log(`${code}: ${items.filter(i=>i.doc).length} atualizados, ${items.filter(i=>!i.doc).length} novos, ${extra.length} existentes preservados.`); if(extra.length)console.log('  Preservados fora da lista: '+extra.map(x=>x.name).join(', '));
  const coach={...info.coach}; if(key(team.coach?.name)===key(coach.name)&&team.coach?.photoUrl)coach.photoUrl=team.coach.photoUrl;
  team.coach=coach;await team.validate();plans.push({team,items});
 }
 if(!apply){console.log('SIMULACAO: nenhuma alteracao na base de dados.');return;}
 for(const {team,items} of plans){for(const {doc,update} of items){if(doc){await Player.updateOne({_id:doc._id},{$set:update},{runValidators:true});}else{await Player.create({...update,teamId:team._id});}}await team.save();console.log('OK: '+team.name);}
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>mongoose.disconnect());
