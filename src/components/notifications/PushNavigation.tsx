import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { router } from "expo-router";
import * as Notifications from "expo-notifications";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "../../lib/supabase";
import { NOTIFICATIONS } from "../../lib/routes";

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

type PushNavigationProps = {
  session: Session | null;
};

function getResponseKey(response: Notifications.NotificationResponse) {
  return `${response.notification.request.identifier}:${response.actionIdentifier}`;
}

export default function PushNavigation({ session }: PushNavigationProps) {
  const handledResponses = useRef(new Set<string>());

  useEffect(() => {
    if (Platform.OS === "web") return;

    const handleResponse = (
      response: Notifications.NotificationResponse,
    ) => {
      const key = getResponseKey(response);
      if (handledResponses.current.has(key)) return;
      handledResponses.current.add(key);
      if (handledResponses.current.size > 32) {
        const oldestKey = handledResponses.current.values().next().value;
        if (oldestKey) handledResponses.current.delete(oldestKey);
      }

      const navigate = async () => {
        try {
          if (!supabase) return;

          if (!session) {
            router.push("/(tabs)/account");
            return;
          }

          router.push(NOTIFICATIONS);
        } catch (error) {
          console.error("Unable to navigate from push notification", error);
        } finally {
          Notifications.clearLastNotificationResponse();
        }
      };

      void navigate();
    };

    const subscription =
      Notifications.addNotificationResponseReceivedListener(handleResponse);

    const lastResponse = Notifications.getLastNotificationResponse();
    if (lastResponse) handleResponse(lastResponse);

    return () => subscription.remove();
  }, [session]);

  return null;
}
