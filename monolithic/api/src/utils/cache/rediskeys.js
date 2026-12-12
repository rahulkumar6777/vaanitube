export const redisCachingKey = {
    UserOtp: (userId) => `vaanitube:registration:otp:${userId}`,
    Sessions: (userId) => `vaanitube:identity:sessions:${userId}`,
    AuthLimit: (action, key) => `vaanitube:identity:limit:${action}:${key}`,
}
