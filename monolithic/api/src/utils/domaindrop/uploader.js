import { progressLogger } from "./uploadProgress.js"
import { drop } from "./domaindrop.js";
import { DomainDropError } from '@domaindrop/node';

export const uploadFileOnDomainDrop = async ({   spaceId, file, mimeType, label, path }) => {
    try {

        const res = await drop.files.upload({
            spaceId: spaceId,
            path,
            file: file,
            mimeType: mimeType,
            concurrency: 4,
            retries: 2,
            onProgress: progressLogger(label),
        })
        return res;

    } catch (error) {
        if (error instanceof DomainDropError) {
            return {
                name: error.name,
                message: error.message,
                status: error.status,
                payload: error.payload,
            }
        } else {
            return {
                error: error.message
            }
        }
    }
}
