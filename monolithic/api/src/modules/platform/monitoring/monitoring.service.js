import { randomUUID } from "node:crypto";

const OPENED = "platform_alert_opened";
const RECOVERED = "platform_alert_recovered";

// One designated worker only. This buffer does not survive a process restart.
export function createMonitoringService({
    collectObservations,
    alertStore,
    discordChannel,
    reminderMs = 3600000,
    logger = console,
    maxBuffered = 100
}) {
    const streaks = new Map();
    const buffers = new Map();
    let persistenceUnavailable = false;
    let droppedBuffers = 0;
    let emergencyBudget = 0;

    function stateFor(rule) {
        const key = `${rule.type}:${rule.source}:${rule.target}`;
        if (!streaks.has(key)) {
            streaks.set(key, {
                failures: 0, successes: 0, firstFailureAt: null,
                knownActive: false, lastActive: null, bufferId: null, checkedRecovery: false
            });
        }
        return streaks.get(key);
    }

    function newBuffer(rule, state, now, count) {
        if (buffers.size >= maxBuffered) {
            const oldestClosed = [...buffers.values()].find(item => item.resolvedAt);
            if (oldestClosed) buffers.delete(oldestClosed.id);
            else {
                droppedBuffers += 1;
                logger.warn("[PLATFORM] Emergency buffer capacity reached.");
                return null;
            }
            droppedBuffers += 1;
            logger.warn("[PLATFORM] Oldest recovered emergency buffer discarded.");
        }

        const record = {
            id: randomUUID(),
            rule: { ...rule },
            state,
            firstSeenAt: state.firstFailureAt ?? now,
            lastSeenAt: now,
            observations: count,
            existingAlertId: count === 0 ? state.lastActive?._id : null,
            knownActive: state.knownActive,
            resolvedAt: null,
            openedSentAt: null,
            recoveredSentAt: null,
            openedAttempts: 0,
            recoveredAttempts: 0,
            nextOpenedAttemptAt: 0,
            nextRecoveredAttemptAt: 0
        };
        buffers.set(record.id, record);
        state.bufferId = record.id;
        return record;
    }

    async function emergency(record, recovered) {
        if (record.rule.severity === "info" || emergencyBudget <= 0) return;

        // An incident already persisted before the outage generally already
        // has an opening delivery. Avoid sending its opening again.
        if (!recovered && record.knownActive) return;
        const prefix = recovered ? "recovered" : "opened";
        const sentField = prefix + "SentAt";
        const attemptsField = prefix + "Attempts";
        const retryField = recovered ? "nextRecoveredAttemptAt" : "nextOpenedAttemptAt";
        if (record[sentField] || record[attemptsField] >= 3 ||
            Date.now() < record[retryField]) return;

        emergencyBudget -= 1;
        const payload = {
            title: record.rule.source.toUpperCase() + (recovered ? " Recovered" : " Incident Detected"),
            message: recovered
                ? "Monitoring reports recovery. The incident history will be saved when MongoDB is available."
                : record.rule.message,
            severity: recovered ? "info" : record.rule.severity,
            occurredAt: recovered ? record.resolvedAt : record.firstSeenAt
        };
        const result = await discordChannel.send(payload, recovered ? RECOVERED : OPENED);

        if (result.attempted !== false) record[attemptsField] += 1;

        if (result.success) {
            record[sentField] = new Date();
            record[prefix + "Payload"] = payload;
        } else if (result.retryable) {
            record[retryField] = Date.now() + Math.max(30000, result.retryAfterMs ?? 0);
        } else {
            record[attemptsField] = 3;
            logger.warn("[PLATFORM] Emergency Discord delivery rejected.");
        }
    }

    async function flushBuffers(onlyClosed = false) {
        for (const record of buffers.values()) {
            if (onlyClosed && !record.resolvedAt) continue;
            try {
                const alert = await alertStore.replay(record);
                buffers.delete(record.id);
                if (record.state.bufferId === record.id) {
                    record.state.bufferId = null;
                    record.state.knownActive = !alert.resolvedAt;
                    record.state.lastActive = alert.resolvedAt ? null : alert;
                }
            } catch {
                persistenceUnavailable = true;
                break;
            }
        }
    }

    async function runCycle() {
        emergencyBudget = 5;
        const rules = await collectObservations();
        const now = new Date();
        const mongoReady = rules.some(rule =>
            rule.source === "mongodb" && rule.type === "dependency_unavailable" && rule.state === "healthy");
        persistenceUnavailable = !mongoReady;
        // A closed buffered episode must be committed before a newer observation
        // for the same target can create another active incident.
        if (!persistenceUnavailable) await flushBuffers(true);

        for (const rule of rules) {
            const state = stateFor(rule);
            const threshold = rule.threshold ?? 2;
            let buffered = state.bufferId ? buffers.get(state.bufferId) : null;

            if (rule.state === "unknown") {
                // A missing measurement cannot prove failure or recovery.
                state.failures = 0;
                state.successes = 0;
                state.firstFailureAt = null;
                continue;
            }

            if (rule.state === "failing") {
                state.successes = 0;
                state.checkedRecovery = false;
                if (!state.failures) state.firstFailureAt = now;
                state.failures += 1;

                if (state.failures < threshold && !buffered && !state.knownActive) continue;
                const count = state.failures === threshold && !buffered && !state.knownActive
                    ? threshold : 1;

                if (buffered) {
                    buffered.observations += count;
                    buffered.lastSeenAt = now;
                    buffered.rule = { ...rule };
                } else if (!persistenceUnavailable) {
                    try {
                        const result = await alertStore.observe({
                            type: rule.type, source: rule.source, target: rule.target,
                            severity: rule.severity, message: rule.message,
                            firstSeenAt: state.knownActive ? now : state.firstFailureAt ?? now,
                            observedAt: now, observationCount: count
                        });
                        state.knownActive = true;
                        state.lastActive = result.alert;
                        // Reminder failure must not re-count a committed observation.
                        try { await alertStore.remind(result.alert, reminderMs); }
                        catch { logger.warn("[PLATFORM] Reminder enqueue unavailable."); }
                    } catch {
                        persistenceUnavailable = true;
                        buffered = newBuffer(rule, state, now, count);
                    }
                } else {
                    buffered = newBuffer(rule, state, now, count);
                }

                if (buffered && persistenceUnavailable) await emergency(buffered, false);
                continue;
            }

            state.failures = 0;
            state.firstFailureAt = null;
            state.successes += 1;

            if (state.successes < threshold) continue;

            if (buffered) {
                buffered.resolvedAt = now;
                state.bufferId = null;
                state.knownActive = false;
                state.lastActive = null;
                state.checkedRecovery = true;
                if (persistenceUnavailable) await emergency(buffered, true);
            } else if (!persistenceUnavailable && !state.checkedRecovery) {
                try {
                    await alertStore.recover(rule);
                    state.knownActive = false;
                    state.lastActive = null;
                    state.checkedRecovery = true;
                } catch {
                    persistenceUnavailable = true;
                }
            }

            // Previously stored incident can recover during a database outage
            // without adding fabricated failed observations.
            if (persistenceUnavailable && state.knownActive && state.lastActive && !state.bufferId) {
                const recovery = newBuffer(rule, state, now, 0);
                if (recovery) {
                    recovery.firstSeenAt = new Date(state.lastActive.firstSeenAt);
                    recovery.lastSeenAt = new Date(state.lastActive.lastSeenAt);
                    recovery.resolvedAt = now;
                    state.bufferId = null;
                    state.knownActive = false;
                    state.lastActive = null;
                    state.checkedRecovery = true;
                    await emergency(recovery, true);
                }
            }
        }

        if (!persistenceUnavailable) await flushBuffers();

        // Retry emergency delivery while storage remains unavailable.
        if (persistenceUnavailable) {
            for (const record of buffers.values()) {
                await emergency(record, Boolean(record.resolvedAt));
            }
        }
    }

    function getStatus() {
        return {
            persistenceUnavailable,
            bufferedIncidents: buffers.size,
            droppedBuffers,
            bufferDurability: "process-memory"
        };
    }

    return { runCycle, getStatus };
}
