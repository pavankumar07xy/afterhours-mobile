import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ScreenBackdrop from "../../components/ScreenBackdrop";

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenLayout={({ children }) => <ScreenBackdrop>{children}</ScreenBackdrop>}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: "#080808" },
        tabBarActiveTintColor: "#FFFFFF",
        tabBarInactiveTintColor: "#777777",
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: "#080808",
          borderTopColor: "#292929",
          borderTopWidth: 1,
          // Reserve the system navigation area below the tab buttons.
          height: 65 + insets.bottom,
          paddingTop: 8,
          paddingBottom: 8 + insets.bottom,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="home-outline"
              color={typeof color === "string" ? color : "#FFFFFF"}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="services"
        options={{
          title: "Services",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="layers-outline"
              color={typeof color === "string" ? color : "#FFFFFF"}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="work"
        options={{
          title: "Work",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="grid-outline"
              color={typeof color === "string" ? color : "#FFFFFF"}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="book"
        options={{
          title: "Book",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="calendar-outline"
              color={typeof color === "string" ? color : "#FFFFFF"}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="person-outline"
              color={typeof color === "string" ? color : "#FFFFFF"}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
