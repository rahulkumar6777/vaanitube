import { classifyDependencyError } from "./dependency-error.js";
import { healthService } from "../../modules/platform/health/health.service.js";
import { recordDependencyRejection } from "../../modules/platform/observability/metrics.service.js";

export function sendDependencyUnavailable(res) {
    recordDependencyRejection();
    res.set("Retry-After", "5");
    res.set("Cache-Control", "no-store");
    return res.status(503).json({
        success: false,
        code: "DEPENDENCY_UNAVAILABLE",
        message: "This service is temporarily unavailable. Please try again shortly."
    });
}

export function returnDependencyError(res, error) {
    const failure = classifyDependencyError(error);
    if (!failure) return false;
    if (failure.failure === "connection-lost") healthService.markUnavailable(failure.dependency);
    sendDependencyUnavailable(res);
    return true;
}

export const returnError = (res, error) => {
  if (returnDependencyError(res, error)) return res;
  return res.status(error.status || 500).json({
    message: error.msg || "Internal server Error"
  });
};
