import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'pothole_secret_key';

export function signToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: '7d' });
}

export function verifyToken(token) {
  return jwt.verify(token, SECRET);
}

export function requireAuth(handler, role = null) {
  return async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    try {
      const decoded = verifyToken(token);
      if (role && decoded.role !== role) {
        return res.status(403).json({ error: 'Access denied' });
      }
      req.user = decoded;
      return handler(req, res);
    } catch {
      return res.status(401).json({ error: 'Invalid token' });
    }
  };
}
