import { PlatformAlert } from "./alert.model.js";

import {
    createOrUpdateAlert
} from "./alert.service.js";

import {
    NOTIFICATION_TYPE_FLAGS
} from "../../notifications/notification.constants.js";


export async function recordAlertWithNotifications(
    input,
    notificationService
) {

    return await PlatformAlert.db.transaction(async session => {

        const result = await createOrUpdateAlert(
            input,
            session
        );


        if (result.created) {

            await notificationService.queuePlatformAlert(
                result.alert,

                NOTIFICATION_TYPE_FLAGS.PLATFORM_ALERT_OPENED,

                { session }
            );
        }


        return result;
    });
}