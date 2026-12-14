export const vaanitubeFilesPathKey = {
    verificationPhoto: (filename, userId) => `users/${userId}/verification/${filename}`,
    profilePic: (filename, userId) => `users/${userId}/profile-pic/${filename}`,
}