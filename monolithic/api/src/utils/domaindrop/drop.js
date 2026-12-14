import { AppError } from '../errors/AppError.js';
import { envs } from '../../lib/env.js';
import { vaanitubeFilesPathKey } from './filesPathkey.js';
import { progressLogger } from './uploadProgress.js';
import { drop } from './domaindrop.js';

export const deleteDomainDropFiles = async (files) => {
    await Promise.all(files.map(async ({ fileId }) => {
        try {
            await drop.files.delete(fileId);
        } catch (error) {
            console.error('DomainDrop cleanup failed', fileId, error.status || error.name);
        }
    }));
};

export const uploadVerificationPhotos = async (files, userId) => {
    const uploaded = [];
    try {
        const { policy } = await drop.storage.get();
        if (policy.visibility !== 'private' || policy.appliedVisibility !== 'private' || policy.status !== 'applied') {
            throw new AppError('Verification requires private storage', 503);
        }

        for (const file of files) {
            const result = await drop.files.upload({
                spaceId: envs.DOMAINDROP_SPACE_ID,
                path: vaanitubeFilesPathKey.verificationPhoto(file.filename, userId),
                file: file.path,
                mimeType: file.mimetype,
                retries: 2,
                onProgress: progressLogger(`Verification photo ${uploaded.length + 1}`)
            });
            if (!result?.id) throw new Error('Missing DomainDrop file ID');
            uploaded.push({ fileId: result.id });
            if (result.status !== 'ready') throw new Error('Incomplete upload');
        }
        return uploaded;
    } catch (error) {
        await deleteDomainDropFiles(uploaded);
        if (error instanceof AppError) throw error;
        console.error('Verification upload failed', error.status || error.name);
        throw new AppError('Could not upload verification photos. Please try again.', 502);
    }
};
