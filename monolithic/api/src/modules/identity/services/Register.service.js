import { getRegistrationLegalRecord } from '../../platform/legal/services/legal.service.js';
import { AppError } from "../../../utils/errors/AppError.js";
import crypto from 'crypto';
import { envs } from "../../../lib/env.js";
import { generateSixDigitCode } from "../../../utils/generateSixDigitCode.js";
import { getRedis } from "../../../config/redis/redis.js";
import { redisCachingKey } from "../../../utils/cache/rediskeys.js";
import { transporter } from "../../../utils/mail/transporter.js";
import { User } from '../models/user.model.js';
import { getLocationFromIP } from "../../../utils/getLocationFromIP.js";
import { uploadVerificationPhotos, deleteDomainDropFiles } from "../../../utils/domaindrop/verificationPhotos/upload.js";
import { creatorVerificationQueue } from "../../../utils/queues/queues.js";


const generateUsername = (fullName) => {
    const cleanName = fullName.toLowerCase().trim().replace(/\s+/g, "").replace(/[^a-z0-9]/g, "");
    const randomPart = crypto.randomBytes(6).toString("hex");
    return `${cleanName.slice(0, 18)}${randomPart}`;
};

const otpHash = (userId, otp) => crypto.createHmac('sha256', envs.REFRESH_TOKEN_SECRET)
    .update(`registration:${userId}:${otp}`).digest('hex');

const consumeOtp = `
    local value = redis.call('GET', KEYS[1])
    if not value then return 0 end
    if value == ARGV[1] then
        redis.call('DEL', KEYS[1], KEYS[2])
        return 1
    end
    local attempts = redis.call('INCR', KEYS[2])
    if attempts == 1 then redis.call('EXPIRE', KEYS[2], 600) end
    if attempts >= 5 then redis.call('DEL', KEYS[1], KEYS[2]) end
    return 0
`;

const startRegistration = async (req, role) => {
    const redis = getRedis();
    const { fullName, email, phoneno, password, age, verificationType, verificationValue, address } = req.body;

    const legal = await getRegistrationLegalRecord(req.body);
    if (await User.exists({ email })) return;

    const location = await getLocationFromIP(req.ip);
    const newUser = new User({
        fullname: fullName,
        username: generateUsername(fullName),
        email,
        phoneNo: phoneno,
        password,
        age,
        role,
        country: location?.country || null,
        state: location?.state || 'Unknown',
        legal,
        registrationExpiresAt: new Date(Date.now() + 600000)
    });

    let photos = [];
    try {
        if (role === 'creator') {
            photos = await uploadVerificationPhotos(req.files, newUser._id);
            newUser.verificationPhotos = photos;
            newUser.verificationType = verificationType;
            newUser.verificationValue = verificationValue;
            newUser.address = address;
        }

        await newUser.save();
    } catch (error) {
        await deleteDomainDropFiles(photos);
        if (error.code === 11000 && error.keyPattern?.email) return;
        throw error;
    }

    const otp = generateSixDigitCode();
    const key = redisCachingKey.UserOtp(newUser._id);
    try {
        await redis.set(key, otpHash(newUser._id, otp), 'EX', 600);
        await transporter.sendMail({
            from: `"VaaniTube" <${envs.EMAIL_USER}>`,
            to: newUser.email,
            subject: 'Your Registration Otp',
            text: `Your Registration otp is ${otp}. It expires in 10 minutes.`
        });
    } catch (error) {
        const result = await User.deleteOne({ _id: newUser._id, status: 'pending' });
        if (result.deletedCount) await deleteDomainDropFiles(photos);
        throw error;
    }
};

export const initRegisterViewer = (req) => startRegistration(req, 'viewer');

export const initRegisterCreatorService = async (req) => {
    if (!Array.isArray(req.files) || req.files.length < 1 || req.files.length > 2) {
        throw new AppError("Upload 1 or 2 verification photos", 400);
    }

    return startRegistration(req, 'creator');
};

export const verifyRegisterService = async (req) => {
    const redis = getRedis();
    const { otp, email } = req.body;
    const pending = {
        email,
        role: { $in: ['viewer', 'creator'] },
        status: 'pending',
        registrationExpiresAt: { $gt: new Date() }
    };
    const user = await User.findOne(pending);
    if (!user) throw new AppError("Invalid or Expired Otp", 400);

    const redisKey = redisCachingKey.UserOtp(user._id);
    const verified = await redis.eval(consumeOtp, 2, redisKey, `${redisKey}:attempts`, otpHash(user._id, otp));
    if (!verified) throw new AppError("Invalid or Expired Otp", 400);

    const updateUserData = user.role === 'viewer' ? {
        $set: { status: "active" },
        $unset: { registrationExpiresAt: "" }
    } : {
        $set: { status: "inactive" },
        $unset: { registrationExpiresAt: "" }
    }

    const userData = await User.findOneAndUpdate(
        { ...pending, _id: user._id, role: user.role, registrationExpiresAt: { $gt: new Date() } },
        updateUserData,
        { returnDocument: "after" }
    );

    if (!userData) throw new AppError("Invalid or Expired Otp", 400);

    if (userData.role === 'creator') {
        await creatorVerificationQueue.add('creatorVerification', {
            fullName: userData.fullname,
            username: userData.username,
            email: userData.email,
            phoneno: userData.phoneNo,
            age: userData.age,
            verificationType: userData.verificationType,
            verificationValue: userData.verificationValue,
            verificationPhotos: userData.verificationPhotos,
            address: userData.address
        })
    }

    return userData.role
}
