
import React, { useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";

import {
  type ProjectMilestone,
  type ProjectDeliverable,
  getDeliverableUrl,
} from "../../lib/project-workspace";

type Props = {
  milestones: ProjectMilestone[];
  deliverables: ProjectDeliverable[];
};

export default function ProjectMilestones({
  milestones,
  deliverables,
}: Props) {
  const [openingId, setOpeningId] = useState<string | null>(null);
  const opening = useRef(false);
  const [fileError, setFileError] = useState("");

  const completed = milestones.filter(
    (m) => m.status === "completed"
  ).length;

  const openFile = async (file: ProjectDeliverable) => {
    if (opening.current) return;
    opening.current = true;
    setFileError("");
    setOpeningId(file.id);

    try {
      const url = await getDeliverableUrl(file.storage_path);
      await Linking.openURL(url);
    } catch {
      setFileError("Unable to open file. Please try again later.");
    } finally {
      setOpeningId(null);
      opening.current = false;
    }
  };

  return (
    <>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>PROJECT MILESTONES</Text>

        <Text style={styles.title}>Creative Journey</Text>

        <Text style={styles.subtitle}>
          {completed} of {milestones.length} milestones completed
        </Text>

        <View style={styles.progressTrack} accessibilityRole="progressbar" accessibilityLabel="Milestones completed" accessibilityValue={{ min: 0, max: Math.max(milestones.length, 1), now: completed, text: `${completed} of ${milestones.length} milestones completed` }}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${
                  milestones.length
                    ? (completed / milestones.length) * 100
                    : 0
                }%`,
              },
            ]}
          />
        </View>

        {milestones.length === 0 && (
          <Text style={styles.subtitle}>
            Our team hasn&apos;t added milestones yet.
          </Text>
        )}

        {milestones.map((milestone, index) => {
          const done = milestone.status === "completed";
          const active = milestone.status === "in_progress";

          return (
            <View key={milestone.id} style={styles.milestone}>
              <View
                style={[
                  styles.circle,
                  done && styles.doneCircle,
                  active && styles.activeCircle,
                ]}
              >
                {done ? (
                  <Ionicons
                    name="checkmark"
                    color="#FFFFFF"
                    size={18}
                  />
                ) : (
                  <Text style={styles.number}>{index + 1}</Text>
                )}
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.milestoneTitle}>
                  {milestone.title}
                </Text>

                <Text style={styles.subtitle}>
                  {milestone.description}
                </Text>

                <Text style={styles.status}>
                  {milestone.status.replace(/_/g, " ")}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.card}>
        <Text style={styles.eyebrow}>SHARED FILES</Text>
        <Text style={styles.title}>Deliverables</Text>
        {fileError ? <Text style={styles.status} accessibilityRole="alert">{fileError}</Text> : null}

        {deliverables.length === 0 && (
          <Text style={styles.subtitle}>
            No files shared yet.
          </Text>
        )}

        {deliverables.map((file) => (
          <Pressable
            key={file.id}
            style={styles.fileRow}
            disabled={openingId !== null}
            accessibilityRole="button"
            accessibilityLabel={`Open ${file.file_name}`}
            accessibilityState={{ disabled: openingId !== null, busy: openingId === file.id }}
            onPress={() => void openFile(file)}
          >
            <View style={styles.fileIcon}>
              <Ionicons
                name="document-outline"
                size={22}
                color="#FF0033"
              />
            </View>

            <Text
              numberOfLines={2}
              style={styles.fileName}
            >
              {file.file_name}
            </Text>

            {openingId === file.id ? (
              <ActivityIndicator color="#FF0033" />
            ) : (
              <Ionicons
                name="download-outline"
                size={21}
                color="#FF647F"
              />
            )}
          </Pressable>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#191919",
    marginHorizontal: 18,
    marginBottom: 20,
    borderRadius: 20,
    padding: 22,
  },
  eyebrow: {
    color: "#FF0033",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "800",
    marginTop: 12,
    marginBottom: 12,
  },
  subtitle: {
    color: "#AAAAAA",
    fontSize: 12,
    lineHeight: 20,
    marginTop: 5,
  },
  progressTrack: {
    backgroundColor: "#393939",
    height: 8,
    borderRadius: 5,
    overflow: "hidden",
    marginTop: 18,
    marginBottom: 20,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#FF0033",
  },
  milestone: {
    flexDirection: "row",
    gap: 14,
    marginTop: 19,
  },
  circle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#333333",
    alignItems: "center",
    justifyContent: "center",
  },
  doneCircle: { backgroundColor: "#FF0033" },
  activeCircle: {
    borderWidth: 2,
    borderColor: "#FF0033",
  },
  number: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  milestoneTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  status: {
    color: "#FF8198",
    textTransform: "capitalize",
    fontSize: 11,
    marginTop: 7,
  },
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#333333",
    paddingVertical: 15,
  },
  fileIcon: {
    backgroundColor: "#302027",
    borderRadius: 12,
    padding: 11,
  },
  fileName: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
});
