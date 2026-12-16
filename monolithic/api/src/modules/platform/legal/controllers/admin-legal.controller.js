import { getLegalDocumentById, getLegalHistory, publishLegalDocument } from '../services/legal.service.js';
import { validateLegalParams, validateLegalUpdate } from '../validators/legal.validator.js';
import { returnError } from '../../../../utils/errors/errorHandler.js';

export async function getAdminLegalController(req, res) {
    try {
        const { type, id } = req.params;
        if (Object.keys(req.query).some(key => id || key !== 'cursor')) {
            return res.status(400).json({ message: 'Invalid legal query.' });
        }
        validateLegalParams(type, id ?? req.query.cursor);
        const data = id ? await getLegalDocumentById(type, id) : await getLegalHistory(type, req.query.cursor);
        return res.json({ success: true, data });
    } catch (error) {
        return returnError(res, error);
    }
}

export async function updateLegalController(req, res) {
    try {
        const input = validateLegalUpdate(req.body, req.params.type, req.params.id);
        const data = await publishLegalDocument(input, req.user._id, req.context);
        return res.status(201).json({ success: true, data });
    } catch (error) {
        if (error.code === 11000 && error.keyPattern?.version) {
            return res.status(409).json({ code: 'VERSION_EXISTS', message: 'That version already exists. Choose a new version.' });
        }
        if (error.status === 409 || (error.code === 11000 && error.keyPattern?.previousVersion)) {
            return res.status(409).json({ code: 'VERSION_CONFLICT', message: 'Another admin published a version. Review it before continuing.' });
        }
        return returnError(res, error);
    }
}
