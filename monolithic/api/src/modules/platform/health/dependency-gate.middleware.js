import { DEPENDENCIES, healthService } from "./health.service.js";
import { sendDependencyUnavailable } from "../../../utils/errors/errorHandler.js";

export function requireDependencies(...names) {
    if (!names.length || names.some(name => !DEPENDENCIES.includes(name))) {
        throw new Error(`Invalid route dependencies: ${names.join(", ")}`);
    }

    return async (req, res, next) => {
        const health = await healthService.checkDependencies(names);
        if (!health.ready) return sendDependencyUnavailable(res);
        return next();
    };
}
