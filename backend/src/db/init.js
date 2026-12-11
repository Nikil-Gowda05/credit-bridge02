require('dotenv').config();
const { getDb, closeDb } = require('./database');

getDb();
console.log('Database initialized successfully.');
closeDb();
