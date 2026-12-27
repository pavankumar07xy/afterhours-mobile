import { useCallback, useState, type PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { useFocusEffect } from "expo-router";
import AnimatedAppBackground from "./AnimatedAppBackground";

/** Each route gets an opaque backing so other routes cannot show through. */
export default function ScreenBackdrop({ children }: PropsWithChildren) {
  const [focused, setFocused] = useState(false);
  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));

  return (
    <View style={styles.screen}>
      {focused && <AnimatedAppBackground />}
      <View style={[styles.content, !focused && styles.hidden]}
        pointerEvents={focused ? "auto" : "none"}
        accessibilityElementsHidden={!focused}
        importantForAccessibility={focused ? "auto" : "no-hide-descendants"}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#080808", overflow: "hidden" },
  content: { flex: 1 },
  // Preserve scroll and animated child measurements while the route is inactive.
  hidden: { opacity: 0 },
});
