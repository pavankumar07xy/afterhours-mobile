import { useEffect } from "react";
import { AccessibilityInfo, AppState, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion,
  useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";

export default function AnimatedAppBackground() {
  const progress = useSharedValue(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let reduced = reduceMotion;
    let foreground = AppState.currentState !== "background" && AppState.currentState !== "inactive";
    const update = () => {
      cancelAnimation(progress);
      if (!foreground || reduced) {
        progress.value = 0;
        return;
      }
      progress.value = withRepeat(withTiming(1, {
        duration: 18000, easing: Easing.inOut(Easing.sin),
      }), -1, true);
    };
    update();
    const appState = AppState.addEventListener("change", (state) => {
      foreground = state === "active";
      update();
    });
    const motion = AccessibilityInfo.addEventListener("reduceMotionChanged", (value) => {
      reduced = value;
      update();
    });
    return () => {
      appState.remove();
      motion.remove();
      cancelAnimation(progress);
    };
  }, [progress, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 0.7 + progress.value * 0.15,
    transform: [
      { scale: 1.02 + progress.value * 0.04 },
      { translateX: progress.value * 8 },
      { translateY: progress.value * -10 },
    ],
  }));

  return (
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" style={styles.background}>
      <Animated.View style={[styles.artwork, animatedStyle]}>
        <Image source={require("../../assets/images/after-hours-background.png")}
          contentFit="fill" style={StyleSheet.absoluteFill} accessible={false} />
      </Animated.View>
      <View style={styles.shade} />
    </View>
  );
}

const styles = StyleSheet.create({
  background: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, backgroundColor: "#080808", overflow: "hidden" },
  artwork: { position: "absolute", top: -18, bottom: -18, left: -18, right: -18 },
  shade: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, backgroundColor: "rgba(8,8,8,0.15)" },
});
