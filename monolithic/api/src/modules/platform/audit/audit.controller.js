import { validateAuditQuery } from "./audit.validator.js";
import { getAuditLogs, getAuditLogById } from "./audit.service.js";


export async function getAuditLogsController(req, res, next) {

    res.set("Cache-Control", "no-store");

    let query;

    // here i validate the audit query
    try {
        query = validateAuditQuery(req.query);
    } catch (error) {
        return res.status(400).json({
            success: false,
            code: "INVALID_QUERY",
            message: error.message
        });
    }

    try {

        const logs = await getAuditLogs(query);

        return res.status(200).json({
            success: true,
            data: logs
        });

    } catch (error) {
        next(error);
    }
}


export async function getAuditLogController(req, res, next) {

    res.set("Cache-Control", "no-store");

    try {

        const { id } = req.params;

        if (!/^[a-fA-F0-9]{24}$/.test(id)) {
            return res.status(400).json({
                success: false,
                code: "INVALID_AUDIT_ID",
                message: "Invalid audit log ID."
            });
        }

        const log = await getAuditLogById(id);

        if (!log) {
            return res.status(404).json({
                success: false,
                code: "AUDIT_LOG_NOT_FOUND",
                message: "Audit log not found."
            });
        }

        return res.status(200).json({
            success: true,
            data: log
        });

    } catch (error) {
        next(error);
    }
}