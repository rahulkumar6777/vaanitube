import bcrypt from 'bcrypt';
import { AppError } from "../../../utils/errors/AppError.js";
import { User } from "../models/user.model.js";

const dummyHash = bcrypt.hashSync('invalid credentials', 10);

export const loginService = async (req) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');

    const valid = user
        ? await user.checkpassword(password, user.password)
        : await bcrypt.compare(password, dummyHash);
    if (!user || !valid) {
        throw new AppError('Invalid Credentials', 401);
    }

    if (user.role === 'creator' && user.status !== 'active') {
        throw new AppError('Your creator account is pending review.', 403);
    }

    if (user.role === 'admin' && (user.status !== 'active' || user.suspendedAt || user.deletedAt)) {
        throw new AppError('Invalid Credentials', 401);
    }

    return user;
}
