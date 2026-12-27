import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  runOnJS,
} from "react-native-reanimated";

type Props = {
  onFinish: () => void;
};

export default function AnimatedSplash({ onFinish }: Props) {
  const starOpacity = useSharedValue(0);
  const starScale = useSharedValue(0.2);
  const starRotation = useSharedValue(-90);
  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.92);
  const logoY = useSharedValue(25);
  const lineWidth = useSharedValue(0);
  const taglineOpacity = useSharedValue(0);
  const screenOpacity = useSharedValue(1);

  useEffect(() => {
    starOpacity.value = withTiming(1, { duration: 450 });
    starScale.value = withTiming(1, {
      duration: 800,
      easing: Easing.out(Easing.cubic),
    });
    starRotation.value = withTiming(0, {
      duration: 800,
      easing: Easing.out(Easing.cubic),
    });
    logoOpacity.value = withDelay(800, withTiming(1, { duration: 900 }));
    logoScale.value = withDelay(800, withTiming(1, { duration: 1000 }));
    logoY.value = withDelay(800, withTiming(0, { duration: 1000 }));
    lineWidth.value = withDelay(2000, withTiming(115, { duration: 500 }));
    taglineOpacity.value = withDelay(2300, withTiming(1, { duration: 500 }));
    screenOpacity.value = withDelay(
      3300,
      withTiming(0, { duration: 500 }, (finished) => {
        if (finished) runOnJS(onFinish)();
      })
    );
  }, [
    lineWidth, logoOpacity, logoScale, logoY, onFinish, screenOpacity,
    starOpacity, starRotation, starScale, taglineOpacity,
  ]);

  const starStyle = useAnimatedStyle(() => ({
    opacity: starOpacity.value,
    transform: [{ scale: starScale.value }, { rotate: `${starRotation.value}deg` }],
  }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }, { translateY: logoY.value }],
  }));
  const lineStyle = useAnimatedStyle(() => ({ width: lineWidth.value }));
  const taglineStyle = useAnimatedStyle(() => ({ opacity: taglineOpacity.value }));
  const screenStyle = useAnimatedStyle(() => ({ opacity: screenOpacity.value }));

  return (
    <Animated.View style={[styles.container, screenStyle]}>
      <View style={styles.center}>
        <Animated.Text style={[styles.star, starStyle]}>✦</Animated.Text>
        <Animated.Image
          source={require("../../assets/images/afterhours-logo-white.png")}
          resizeMode="contain"
          style={[styles.logo, logoStyle]}
        />
        <Animated.View style={[styles.line, lineStyle]} />
        <Animated.Text style={[styles.tagline, taglineStyle]}>
          CREATIVE &amp; DIGITAL STUDIO
        </Animated.Text>
      </View>
      <Text style={styles.footer}>BRANDING · DIGITAL · CREATIVE</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: "#080808",
    alignItems: "center", justifyContent: "center",
  },
  center: { alignItems: "center", width: "100%" },
  star: { color: "#FFFFFF", fontSize: 45, marginBottom: 8 },
  logo: { width: "90%", maxWidth: 380, height: 230 },
  line: { height: 1, backgroundColor: "#FFFFFF", marginTop: 5 },
  tagline: { color: "#BBBBBB", fontSize: 10, letterSpacing: 2.5, marginTop: 22 },
  footer: { position: "absolute", bottom: 42, color: "#777777", fontSize: 9, letterSpacing: 2.5 },
});
