import countries from "i18n-iso-countries";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";



export const isValidCountry = (value) => {
    return /^[A-Z]{2}$/.test(value)
        && countries.isValid(value);
};

export const isValidBirthDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return false;
    }

    const today = new Date().toISOString().slice(0, 10);

    return (
        date.toISOString().slice(0, 10) === value &&
        value <= today &&
        value >= "1900-01-01"
    );
};

export const calculateAge = (birthDate) => {
    if (!birthDate || !isValidBirthDate(birthDate)) {
        return null;
    }

    const birth = new Date(birthDate);
    const today = new Date();

    let age = today.getUTCFullYear() - birth.getUTCFullYear();
    const month = today.getUTCMonth() - birth.getUTCMonth();

    if (
        month < 0 ||
        (
            month === 0 &&
            today.getUTCDate() < birth.getUTCDate()
        )
    ) {
        age--;
    }

    return age;
};

export const normalizePhoneNumber = (value) => {
    const phone = parsePhoneNumberFromString(value, {
        extract: false
    });

    if (!phone || !phone.isValid() || phone.ext) {
        return null;
    }

    return phone.number;
};