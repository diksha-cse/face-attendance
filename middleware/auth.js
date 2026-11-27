const jwt = require('jsonwebtoken');

function auth(roles = []) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Token missing hai' });

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (roles.length && !roles.includes(decoded.role)) {
        return res.status(403).json({ error: 'Access allowed nahi hai' });
      }
      req.user = decoded;
      next();
    } catch {
      res.status(401).json({ error: 'Token invalid ya expire ho gaya' });
    }
  };
}

module.exports = auth;