import { verifyJwt } from './verifyJwt.middleware.js';

export const authenticate = (req, res, next) => {
    return verifyJwt(req, res, next, 'admin');
};