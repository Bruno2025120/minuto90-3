require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Team = require('../models/Team');
const Player = require('../models/Player');

const ARSENAL_COACH = {
  name: 'Mikel Arteta',
  age: 44,
  height: 175,
  marketValue: '',
  photoUrl: '',
};

const ARSENAL_PLAYERS = [
  { number: 1,  name: 'David Raya',          age: 31, position: 'Guarda-Redes', detailedPosition: 'GR',          height: 183, marketValue: '€26M',   photoUrl: '/uploads/players/arsenal/david-raya.png' },
  { number: 13, name: 'Kepa Arrizabalaga',   age: 32, position: 'Guarda-Redes', detailedPosition: 'GR',          height: 189, marketValue: '€4,5M',  photoUrl: '/uploads/players/arsenal/kepa-arrizabalaga.png' },
  { number: 30, name: 'Illan Meslier',       age: 26, position: 'Guarda-Redes', detailedPosition: 'GR',          height: 196, marketValue: '€7,9M',  photoUrl: '/uploads/players/arsenal/illan-meslier.png' },

  { number: 2,  name: 'William Saliba',      age: 25, position: 'Defesa',       detailedPosition: 'DC',          height: 193, marketValue: '€110M',  photoUrl: '/uploads/players/arsenal/william-saliba.png' },
  { number: 3,  name: 'Cristhian Mosquera',  age: 22, position: 'Defesa',       detailedPosition: 'DC, DD',      height: 188, marketValue: '€56M',   photoUrl: '/uploads/players/arsenal/cristhian-mosquera.png' },
  { number: 4,  name: 'Ben White',           age: 29, position: 'Defesa',       detailedPosition: 'DD',          height: 185, marketValue: '€39M',   photoUrl: '/uploads/players/arsenal/ben-white.png' },
  { number: 5,  name: 'Piero Hincapié',      age: 24, position: 'Defesa',       detailedPosition: 'DE, DC',      height: 183, marketValue: '€60M',   photoUrl: '/uploads/players/arsenal/piero-hincapie.png' },
  { number: 6,  name: 'Gabriel',             age: 29, position: 'Defesa',       detailedPosition: 'DC',          height: 190, marketValue: '€74M',   photoUrl: '' },
  { number: 12, name: 'Jurriën Timber',      age: 25, position: 'Defesa',       detailedPosition: 'DD, DE',      height: 179, marketValue: '€66M',   photoUrl: '/uploads/players/arsenal/jurrien-timber.png' },
  { number: 15, name: 'Ezri Konsa',          age: 29, position: 'Defesa',       detailedPosition: 'DC',          height: 183, marketValue: '€58M',   photoUrl: '/uploads/players/arsenal/ezri-konsa.png' },
  { number: 33, name: 'Riccardo Calafiori',  age: 24, position: 'Defesa',       detailedPosition: 'DE, DC',      height: 183, marketValue: '€77M',   photoUrl: '/uploads/players/arsenal/riccardo-calafiori.png' },

  { number: 8,  name: 'Martin Ødegaard',     age: 28, position: 'Médio',        detailedPosition: 'MO, MC',      height: 176, marketValue: '€68M',   photoUrl: '/uploads/players/arsenal/martin-odegaard.png' },
  { number: 10, name: 'Eberechi Eze',        age: 28, position: 'Médio',        detailedPosition: 'MO, EE, MC, MD', height: 173, marketValue: '€58M', photoUrl: '/uploads/players/arsenal/eberechi-eze.png' },
  { number: 23, name: 'Mikel Merino',        age: 30, position: 'Médio',        detailedPosition: 'MC, MD, MO',  height: 188, marketValue: '€20M',   photoUrl: '/uploads/players/arsenal/mikel-merino.png' },
  { number: 36, name: 'Martín Zubimendi',    age: 27, position: 'Médio',        detailedPosition: 'MD, MC, DD',  height: 180, marketValue: '€70M',   photoUrl: '/uploads/players/arsenal/martin-zubimendi.png' },
  { number: 39, name: 'Bruno Guimarães',     age: 29, position: 'Médio',        detailedPosition: 'MD, MC, MO',  height: 182, marketValue: '€67M',   photoUrl: '/uploads/players/arsenal/bruno-guimaraes.png' },
  { number: 41, name: 'Declan Rice',         age: 27, position: 'Médio',        detailedPosition: 'MD, MC',      height: 185, marketValue: '€110M',  photoUrl: '/uploads/players/arsenal/declan-rice.png' },
  { number: 49, name: 'Myles Lewis-Skelly',  age: 20, position: 'Médio',        detailedPosition: 'MD, DE, MC',  height: 178, marketValue: '€73M',   photoUrl: '/uploads/players/arsenal/myles-lewis-skelly.png' },

  { number: 7,  name: 'Bukayo Saka',         age: 25, position: 'Avançado',     detailedPosition: 'ED, MO',      height: 178, marketValue: '€97M',   photoUrl: '/uploads/players/arsenal/bukayo-saka.png' },
  { number: 14, name: 'Viktor Gyökeres',     age: 28, position: 'Avançado',     detailedPosition: 'PL',          height: 187, marketValue: '€58M',   photoUrl: '/uploads/players/arsenal/viktor-gyokeres.png' },
  { number: 17, name: 'Christos Tzolis',     age: 24, position: 'Avançado',     detailedPosition: 'EE, ME, MO',  height: 179, marketValue: '€49M',   photoUrl: '/uploads/players/arsenal/christos-tzolis.png' },
  { number: 20, name: 'Noni Madueke',        age: 24, position: 'Avançado',     detailedPosition: 'ED, EE',      height: 182, marketValue: '€53M',   photoUrl: '/uploads/players/arsenal/noni-madueke.png' },
  { number: 29, name: 'Kai Havertz',         age: 27, position: 'Avançado',     detailedPosition: 'PL, MO, MC',  height: 187, marketValue: '€54M',   photoUrl: '/uploads/players/arsenal/kai-havertz.png' },
  { number: 56, name: 'Max Dowman',          age: 16, position: 'Avançado',     detailedPosition: 'ED, MO',      height: 183, marketValue: '€60M',   photoUrl: '/uploads/players/arsenal/max-dowman.png' },
];

(async () => {
  try {
    await connectDB();
    const arsenal = await Team.findOne({ $or: [{ shortName: 'ARS' }, { name: /^Arsenal$/i }] });
    if (!arsenal) {
      console.error('Equipa Arsenal não encontrada na base de dados.');
      process.exit(1);
    }

    arsenal.coach = ARSENAL_COACH;
    await arsenal.save();

    await Player.deleteMany({ teamId: arsenal._id });
    const docs = ARSENAL_PLAYERS.map((p) => ({ ...p, teamId: arsenal._id }));
    await Player.insertMany(docs);

    console.log(`Arsenal atualizado! Treinador: ${ARSENAL_COACH.name} | Plantel: ${docs.length} jogadores.`);
  } catch (err) {
    console.error('Erro ao importar Arsenal:', err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
})();
