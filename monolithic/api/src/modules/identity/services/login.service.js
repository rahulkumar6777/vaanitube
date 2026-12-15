import bcrypt from 'bcrypt';
import { AppError } from "../../../utils/errors/AppError.js";
import { User } from "../models/user.model.js";

const dummyHash = bcrypt.hashSync('invalid credentials', 10);

export const loginService = async (req) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email })
        .select('role status suspendedAt deletedAt +password').maxTimeMS(2500);

    const valid = user
        ? await user.checkpassword(password, user.password)
        : await bcrypt.compare(password, dummyHash);
    if (!user || !valid || user.suspendedAt || user.deletedAt) {
        throw new AppError('Invalid Credentials', 401);
    }

    if (user.role === 'creator' && ['pending', 'inactive'].includes(user.status)) {
        throw new AppError('Your creator account is pending review.', 403);
    }

    if (user.status !== 'active') {
        throw new AppError('Invalid Credentials', 401);
    }

    return user;
}
