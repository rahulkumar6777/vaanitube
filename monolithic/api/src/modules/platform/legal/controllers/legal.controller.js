import { getCurrentDocument, getLegalVersions } from '../services/legal.service.js';
import { renderLegalPage } from '../views/legalPage.js';
import { returnError } from '../../../../utils/errors/errorHandler.js';

export const getLegalVersionsController = async (_req, res) => {
    try {
        return res.set('Cache-Control', 'no-store').json(await getLegalVersions());
    } catch (error) {
        return returnError(res, error);
    }
};

const sendDocument = async (req, res, type) => {
    res.set('Cache-Control', 'no-store');
    try {
        const document = await getCurrentDocument(type);
        const { version } = req.query;
        if (version !== undefined && version !== document.version) {
            return res.status(409).send('This document has changed. Reload signup to review the latest version.');
        }

        return res.send(renderLegalPage(document));
    } catch (error) {
        return returnError(res, error);
    }
};

export const getTermsController = (req, res) => sendDocument(req, res, 'terms');

export const getPrivacyNoticeController = (req, res) => sendDocument(req, res, 'privacy');
