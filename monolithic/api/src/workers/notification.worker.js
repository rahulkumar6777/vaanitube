import { randomUUID } from "node:crypto";
import { createWorkerLoop } from "./worker-loop.js";

const queryTimeout = 2500;
const leaseMs = 120000;

export function getRetryDelay(attempts, retryAfterMs = 0) {
    const backoff = Math.min(300000, 5000 * 2 ** Math.min(10, Math.max(0, attempts - 1)));
    const providerDelay = Number.isFinite(retryAfterMs) && retryAfterMs > 0 ? retryAfterMs : 0;
    return Math.max(backoff, providerDelay) + Math.floor(Math.random() * 1000);
}

export function createNotificationWorker({
    Delivery,
    notificationService,
    intervalMs = 5000,
    batchSize = 20,
    logger = console
}) {
    if (!Number.isSafeInteger(batchSize) || batchSize < 1 || batchSize > 100) {
        throw new Error("Invalid notification batch size");
    }

    let stopping = false;

    // Exhausted, interrupted deliveries cannot be left in sending forever.
    async function expireExhaustedClaims() {
        const now = new Date();
        await Delivery.updateMany({
            status: "sending",
            leaseUntil: { $lte: now },
            $expr: { $gte: ["$attempts", "$maxAttempts"] }
        }, {
            $set: {
                status: "failed",
                lastErrorCode: "DELIVERY_LEASE_EXPIRED_OUTCOME_UNKNOWN",
                nextAttemptAt: null,
                leaseUntil: null,
                claimToken: null
            }
        }).maxTimeMS(queryTimeout);
    }

    async function claimDelivery() {
        const now = new Date();
        return await Delivery.findOneAndUpdate({
            $expr: { $lt: ["$attempts", "$maxAttempts"] },
            $or: [
                { status: "pending", nextAttemptAt: { $lte: now } },
                { status: "sending", leaseUntil: { $lte: now } }
            ]
        }, {
            $set: {
                status: "sending",
                claimToken: randomUUID(),
                leaseUntil: new Date(+now + leaseMs),
                lastAttemptAt: now
            },
            $inc: { attempts: 1 }
        }, {
            sort: { nextAttemptAt: 1, _id: 1 },
            returnDocument: "after",
            runValidators: true
        }).maxTimeMS(queryTimeout).lean();
    }

    function ownership(delivery) {
        return {
            _id: delivery._id,
            status: "sending",
            claimToken: delivery.claimToken,
            leaseUntil: { $gt: new Date() }
        };
    }

    async function deliver(delivery) {
        let lost = false;
        let renewing = false;

        // SMTP socket inactivity limits are not total deadlines.
        // Renew ownership while the network operation is actually in progress.
        const renewTimer = setInterval(async () => {
            if (renewing || lost) return;
            renewing = true;
            try {
                const result = await Delivery.updateOne(ownership(delivery), {
                    $set: { leaseUntil: new Date(Date.now() + leaseMs) }
                }).maxTimeMS(queryTimeout);
                if (!result.matchedCount) lost = true;
            } catch {
                lost = true;
                logger.warn("[NOTIFICATION] Lease renewal unavailable.");
            } finally {
                renewing = false;
            }
        }, 30000);
        renewTimer.unref();

        let result;
        try {
            result = await notificationService.deliverNotification(delivery);
        } catch {
            // Recipient lookup can fail before a provider request.
            // Count the processing failure as a bounded attempt.
            result = { success: false, retryable: true, attempted: true,
                errorCode: "NOTIFICATION_PROCESSING_FAILED" };
        } finally {
            clearInterval(renewTimer);
        }

        if (lost) {
            logger.warn("[NOTIFICATION] Claim lost; leaving outcome for lease recovery.");
            return;
        }

        const now = new Date();
        const code = typeof result?.errorCode === "string" &&
            /^[A-Z0-9_]{1,100}$/.test(result.errorCode)
            ? result.errorCode : "NOTIFICATION_DELIVERY_FAILED";

        const state = {
            claimToken: null,
            leaseUntil: null,
            nextAttemptAt: null,
            lastErrorCode: code
        };
        let refund = false;

        if (result?.success) {
            state.status = "sent";
            state.sentAt = now;
            state.lastErrorCode = "";
        } else if (result?.skipped) {
            state.status = "skipped";
        } else if (result?.retryable) {
            // A local Discord cooldown never made a provider request.
            refund = result.attempted === false &&
                code === "DISCORD_RATE_LIMITED" &&
                Number.isFinite(result.retryAfterMs) && result.retryAfterMs > 0;
            const used = delivery.attempts - (refund ? 1 : 0);
            if (used < delivery.maxAttempts) {
                state.status = "pending";
                state.nextAttemptAt = new Date(+now + getRetryDelay(used, result.retryAfterMs));
            } else {
                state.status = "failed";
            }
        } else {
            state.status = "failed";
        }

        const update = { $set: state };
        if (refund) update.$inc = { attempts: -1 };

        // An expired or older claim can never overwrite a newer claim.
        const saved = await Delivery.updateOne(ownership(delivery), update, {
            runValidators: true
        }).maxTimeMS(queryTimeout);

        if (!saved.matchedCount) {
            logger.warn("[NOTIFICATION] Delivery outcome could not be recorded under current claim.");
        }
    }

    async function runCycle() {
        await expireExhaustedClaims();
        for (let index = 0; index < batchSize && !stopping; index += 1) {
            const delivery = await claimDelivery();
            if (!delivery) break;
            await deliver(delivery);
        }
    }

    const loop = createWorkerLoop("notification-worker", runCycle, {
        intervalMs,
        staleAfterMs: Math.max(180000, intervalMs * 3),
        logger
    });
    return {
        ...loop,
        start() { stopping = false; loop.start(); },
        stop() { stopping = true; return loop.stop(); }
    };
}
