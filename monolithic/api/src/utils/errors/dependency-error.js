import mongoose from "mongoose";
import Redis from "ioredis";

const { ReplyError } = Redis;

export class DependencyError extends Error {
    constructor(dependency, failure, options) {
        super("Dependency operation failed", options);
        this.dependency = dependency;
        this.failure = failure;
    }
}

export function classifyDependencyError(error) {
    if (error instanceof DependencyError) return error;

    const mongo = mongoose.mongo;
    if (error instanceof mongo.MongoNetworkError || error instanceof mongo.MongoServerSelectionError ||
        error instanceof mongoose.Error.MongooseServerSelectionError ||
        error instanceof mongo.MongoNotConnectedError || error instanceof mongo.MongoTopologyClosedError) {
        return new DependencyError("mongodb", "connection-lost");
    }
    if (error instanceof mongo.MongoOperationTimeoutError || (error instanceof mongo.MongoDriverError && error.name === "WaitQueueTimeoutError") ||
        (error instanceof mongo.MongoServerError && error.code === 50)) {
        return new DependencyError("mongodb", "operation-timeout");
    }
    if ((error instanceof Error && error.name === "MaxRetriesPerRequestError") ||
        error?.message === "Connection is closed." ||
        error?.message === "Stream isn't writeable and enableOfflineQueue options is false" ||
        (error instanceof ReplyError && /^(LOADING|READONLY|CLUSTERDOWN|MASTERDOWN|TRYAGAIN)\b/.test(error.message))) {
        return new DependencyError("redis", "connection-lost");
    }
    if (error?.message === "Command timed out") {
        return new DependencyError("redis", "operation-timeout");
    }
    return null;
}
