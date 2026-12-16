import { validateSecurityEventQuery } from "./security-event.validator.js";
import { getSecurityEvents, getSecurityEventById } from "./security-event.service.js";


export async function getSecurityEventsController(req, res, next) {

    res.set("Cache-Control", "no-store");

    let query;

    // here i validate the security event query
    try {
        query = validateSecurityEventQuery(req.query);
    } catch (error) {
        return res.status(400).json({
            success: false,
            code: "INVALID_QUERY",
            message: error.message
        });
    }

    try {

        const events = await getSecurityEvents(query);

        return res.status(200).json({
            success: true,
            data: events
        });

    } catch (error) {
        next(error);
    }
}


export async function getSecurityEventController(req, res, next) {

    res.set("Cache-Control", "no-store");

    try {

        const { id } = req.params;

        if (!/^[a-fA-F0-9]{24}$/.test(id)) {
            return res.status(400).json({
                success: false,
                code: "INVALID_SECURITY_EVENT_ID",
                message: "Invalid security event ID."
            });
        }

        const event = await getSecurityEventById(id);

        if (!event) {
            return res.status(404).json({
                success: false,
                code: "SECURITY_EVENT_NOT_FOUND",
                message: "Security event not found."
            });
        }

        return res.status(200).json({
            success: true,
            data: event
        });

    } catch (error) {
        next(error);
    }
}