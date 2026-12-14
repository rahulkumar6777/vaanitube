export const FEATURE_FLAGS = Object.freeze({
    REGISTRATION: "registration",
    LOGIN: "login",
    CHANNEL_CREATION: "channelCreation",
    VIDEO_UPLOAD: "videoUpload",
    PAYMENTS: "payments",
    COMMENTS: "comments",
    LIVE_STREAMING: "liveStreaming"
});

export const DEFAULT_FEATURE_FLAGS = Object.freeze({
    registration: true,
    login: true,
    channelCreation: true,
    videoUpload: false,
    payments: true,
    comments: false,
    liveStreaming: false
});

export const FEATURE_KEYS = Object.freeze(
    Object.values(FEATURE_FLAGS)
);