import { Link, Stack } from "expo-router";
import { View, Text, StyleSheet } from "react-native";
import { APP_HOME } from "../lib/routes";

export default function NotFoundScreen() {
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: "Not Found" }} />

      <Text style={styles.title}>Page not found.</Text>
      <Text style={styles.subtitle}>
        This page may have moved or is no longer available.
      </Text>

      <Link href={APP_HOME} style={styles.link}>
        BACK TO HOME
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 29,
    fontWeight: "900",
  },
  subtitle: {
    color: "#AAAAAA",
    fontSize: 14,
    textAlign: "center",
    marginTop: 15,
    lineHeight: 23,
  },
  link: {
    color: "#FF0033",
    fontSize: 13,
    fontWeight: "800",
    marginTop: 30,
  },
});
