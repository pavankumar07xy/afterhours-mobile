import React, { useCallback } from "react";
import { router, type Href } from "expo-router";
import AnimatedSplash from "../../components/splash/AnimatedSplash";

export default function Index() {
  const handleFinish = useCallback(() => {
    router.replace("/(tabs)" as Href);
  }, []);

  return <AnimatedSplash onFinish={handleFinish} />;
}
