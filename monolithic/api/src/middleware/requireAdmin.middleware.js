const RECENT_LOGIN_MS = 15 * 60 * 1000;

export const requireAdmin = (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.user?.role !== 'admin' || req.user.scope !== 'admin') {
        return res.status(403).json({ message: 'Administrator access required' });
    }

    // Refreshing a token does not count as a new password login.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
        (!Number.isSafeInteger(req.user.sessionCreatedAt) || Date.now() - req.user.sessionCreatedAt >= RECENT_LOGIN_MS)) {
        return res.status(401).json({ message: 'Sign in again before changing admin settings' });
    }

    next();
};