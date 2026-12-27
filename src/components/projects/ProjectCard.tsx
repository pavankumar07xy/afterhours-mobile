import { getEntranceAnimation } from '../../lib/entrance-animation';
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInUp } from "react-native-reanimated";

import {
  type ClientProject,
  getProjectStage,
  getProjectStatusLabel,
} from "../../lib/client-projects";

type Props = {
  project: ClientProject;
  index: number;
  onPress: () => void;
};

export default function ProjectCard({ project, index, onPress }: Props) {
  const stage = getProjectStage(project.status);

  return (
    <Animated.View
      entering={getEntranceAnimation(FadeInUp.delay(Math.min(index, 6) * 75).duration(450))}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`View ${project.title}`}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={styles.topRow}>
          <View style={styles.iconBox}>
            <Ionicons
              name="folder-open-outline"
              size={24}
              color="#FF0033"
            />
          </View>

          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {getProjectStatusLabel(project.status)}
            </Text>
          </View>
        </View>

        <Text style={styles.title}>{project.title}</Text>

        <Text numberOfLines={2} style={styles.description}>
          {project.description || "Your project is being prepared."}
        </Text>

        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>PROJECT STAGE</Text>
          <Text style={styles.progressValue}>{stage} OF 4</Text>
        </View>

        <View style={styles.progressRow}>
          {[1, 2, 3, 4].map((step) => (
            <View
              key={step}
              style={[styles.segment, step <= stage && styles.activeSegment]}
            />
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>VIEW PROJECT</Text>
          <Ionicons name="arrow-forward" size={18} color="#FF0033" />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#191919",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#303030",
    marginBottom: 15,
  },
  pressed: {
    opacity: 0.8,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#302027",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    backgroundColor: "#39212A",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  badgeText: {
    color: "#FF8198",
    fontSize: 11,
    fontWeight: "700",
  },
  title: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    marginTop: 18,
  },
  description: {
    color: "#AAAAAA",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 9,
  },
  progressHeader: {
    marginTop: 24,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  progressLabel: {
    color: "#AAAAAA",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  progressValue: {
    color: "#FF647F",
    fontSize: 10,
    fontWeight: "800",
  },
  progressRow: {
    flexDirection: "row",
    gap: 5,
    marginTop: 12,
  },
  segment: {
    flex: 1,
    height: 7,
    borderRadius: 5,
    backgroundColor: "#3A3A3A",
  },
  activeSegment: {
    backgroundColor: "#FF0033",
  },
  footer: {
    marginTop: 23,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#333333",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
});
