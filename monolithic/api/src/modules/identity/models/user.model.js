import mongoose from 'mongoose';
import * as bcrypt from 'bcrypt';
import { isValidBirthDate, isValidCountry } from '../../../utils/profile.js';


const userschema = new mongoose.Schema({
    fullname: {
        type: String,
        required: true,
        trim: true,
    },
    username: {
        type: String,
        trim: true,
        lowercase: true,
        minlength: 3,
        maxlength: 30,
        match: /^[a-z0-9_]+$/
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        unique: true,
        match: /^[^\s@]+@[^\s@]+$/u,
        maxlength: [254, 'Email address is too long']
    },
    phoneNo: {
        type: String,
        trim: true,
    },
    age: {
        type: Number,
        min: 10,
        max: 120
    },
    birthDate: {
        type: String,
        default: null,
        validate: {
            validator: value =>
                value === null || isValidBirthDate(value),
            message: "Invalid date of birth"
        }
    },
    verificationType: {
        type: String,
        required: function () { return this.role === 'creator'; },
        enum: ["pan", "aadhaar", "passport", "voterid", "drivinglicense"]
    },
    verificationValue: {
        type: String,
        required: function () { return this.role === 'creator'; },
        trim: true
    },
    verificationPhotos: [
        {
            fileId: {
                type: String,
                required: true
            },
            publicUrl: {
                type: String,
                required: true
            }
        }
    ],
    address: {
        type: String,
    },
    password: {
        select: false,
        type: String,
        required: true
    },
    country: {
        type: String,
        uppercase: true,
        trim: true,
        default: null,
        validate: {
            validator: value =>
                value === null || isValidCountry(value),
            message: "Invalid country code"
        }
    },
    state: {
        type: String,
        required: true
    },
    // adId: {
    //     type: String,
    //     required: true
    // },
    profilepic: {
        type: String,
    },
    profilefileid: {
        type: String,
        default: null
    },
    role: {
        type: String,
        required: true,
        enum: ['creator', 'viewer', 'admin'],
        default: 'viewer'
    },
    status: {
        type: String,
        enum: ["pending", "inactive", "active", "blocked", "deleted"],
        default: "pending"
    },
    suspendedAt: {
        type: Date,
        default: null
    },

    deletedAt: {
        type: Date,
        default: null
    },
    registrationExpiresAt: {
        type: Date
    },
    developerTerms: {
        version: String,
        acceptedAt: Date
    },

    legal: {
        termsAcceptedAt: {
            type: Date,
            default: null
        },

        termsVersion: {
            type: String,
            default: null
        },

        privacyNoticeVersion: {
            type: String,
            default: null
        },

        privacyNoticeAcknowledgedAt: {
            type: Date,
            default: null
        }
    }
}, {
    timestamps: true,
    strict: "throw",

}
);


userschema.index(
    { registrationExpiresAt: 1 },
    {
        expireAfterSeconds: 0,
        partialFilterExpression: { status: 'pending' },
    }
);

userschema.statics.findActiveAccount = function (_id) {
    return this.findOne({ _id, status: 'active', suspendedAt: null, deletedAt: null })
        .select('role').lean();
};

userschema.pre("save", async function () {
    if (this.isModified('password')) {
        this.password = await bcrypt.hash(this.password, 10)
    }
})

userschema.methods.checkpassword = async function (oldpassword) {
    const result = await bcrypt.compare(oldpassword, this.password)
    return result;
}

export const User = mongoose.model('User', userschema);
