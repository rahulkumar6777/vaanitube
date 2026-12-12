import bcrypt from 'bcrypt';
import { AppError } from "../../../utils/errors/AppError.js";
import { User } from "../models/user.model.js";

const dummyHash = bcrypt.hashSync('invalid credentials', 10);

export const loginService = async (req) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    const valid = await bcrypt.compare(password, user?.password || dummyHash);

    if (!user || !valid || user.status !== 'active' || user.suspendedAt || user.deletedAt) {
        throw new AppError('Invalid Credentials', 401);
    }

    return user;
}
