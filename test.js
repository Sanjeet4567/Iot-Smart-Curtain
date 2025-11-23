const mongoose = require('mongoose');

async function checkMongoURI(uri) {
  try {
    await mongoose.connect(uri);
    console.log('MongoDB URI is working: Successfully connected to the database.');
    // You can also perform a simple operation to confirm
    const db = mongoose.connection.db;
    const databases = await db.admin().listDatabases();
    console.log('Databases found:', databases.databases.map(d => d.name));
    await mongoose.disconnect();
  } catch (error) {
    console.error('MongoDB URI is NOT working:', error.message);
  }
}

// Fix: Corrected database name from "smart-curatin" to "smart-curtain"
// Also, ensure your MongoDB Atlas credentials are correct and the IP is whitelisted
const mongoURI = ''; // Replace with your URI
checkMongoURI(mongoURI);