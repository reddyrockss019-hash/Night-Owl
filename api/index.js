let app, startupError;
try { app = require('../nightowl-core.js'); } catch (e) { startupError = e; }
module.exports = (req, res) => {
  if (startupError) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ e: 'Startup error', detail: String(startupError.message).slice(0, 200) }));
  }
  return app.serverless(req, res);
};
