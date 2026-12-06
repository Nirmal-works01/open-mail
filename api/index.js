// Vercel / serverless entry point.
// server.js guards app.listen behind `require.main === module`,
// so requiring it here starts no long-running listener.
const app = require('../server.js');

module.exports = app;
