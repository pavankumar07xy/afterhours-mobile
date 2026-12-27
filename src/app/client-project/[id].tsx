import { getEntranceAnimation } from '../../lib/entrance-animation';
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  router,
  type Href,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";
import ChatPreview from "../../components/projects/ChatPreview";

import {
  type ClientProject,
  PROJECT_STAGES,
  fetchClientProject,
  getProjectStage,
  getProjectStatusLabel,
} from "../../lib/client-projects";
import ProjectMilestones from "../../components/projects/ProjectMilestones";
import {
  type ProjectMilestone,
  type ProjectDeliverable,
  loadProjectWorkspace,
} from "../../lib/project-workspace";

export default function ClientProjectDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();

  const [project, setProject] = useState<ClientProject | null>(null);
  const [milestones, setMilestones] = useState<ProjectMilestone[]>([]);
  const [deliverables, setDeliverables] = useState<ProjectDeliverable[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");

    try {
      if (!id) throw new Error("Invalid project.");
      const data = await fetchClientProject(id);
      setProject(data);

      if (data) {
        const workspace = await loadProjectWorkspace(id);
        setMilestones(workspace.milestones);
        setDeliverables(workspace.deliverables);
      } else {
        setMilestones([]);
        setDeliverables([]);
      }
    } catch (err: unknown) {
      setProject(null);
      setMilestones([]);
      setDeliverables([]);
      setError(
        err instanceof Error ? err.message : "Unable to load project workspace."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load])
  );

  const stage = project ? getProjectStage(project.status) : 0;

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor="#FF0033"
          />
        }
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 45,
        }}
      >
        <Pressable
          style={styles.back}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/client-project' as Href);
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </Pressable>

        {loading ? (
          <ActivityIndicator
            color="#FF0033"
            size="large"
            style={styles.loading}
            accessibilityLabel="Loading project"
          />
        ) : !project ? (
          <View style={styles.section}>
            <Text style={styles.heading}>Project unavailable</Text>
            <Text style={styles.body}>
              {error ||
                "This project was not found or is not assigned to your account."}
            </Text>
            {error ? (
              <Pressable
                onPress={() => {
                  setLoading(true);
                  void load();
                }}
                accessibilityRole="button"
              >
                <Text style={styles.retry}>TRY AGAIN</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <>
            <Animated.View
              entering={getEntranceAnimation(FadeInUp.duration(500))}
              style={styles.section}
            >
              <Text style={styles.eyebrow}>AFTER HOURS / PROJECT DETAILS</Text>
              <Text style={styles.heading}>
                {project.title}
                <Text style={styles.red}>.</Text>
              </Text>

              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {getProjectStatusLabel(project.status)}
                </Text>
              </View>

              <Text style={styles.date}>
                Created {new Date(project.created_at).toLocaleDateString()}
              </Text>
            </Animated.View>

            <Animated.View
              entering={getEntranceAnimation(FadeInUp.delay(100).duration(500))}
              style={styles.card}
            >
              <Text style={styles.eyebrow}>PROJECT OVERVIEW</Text>
              <Text style={styles.cardTitle}>About your project</Text>
              <Text style={styles.body}>
                {project.description ||
                  "Your project details will be updated by our team."}
              </Text>
            </Animated.View>

            <Animated.View
              entering={getEntranceAnimation(FadeInUp.delay(180).duration(500))}
              style={styles.card}
            >
              <Text style={styles.eyebrow}>PROJECT TRACKER</Text>
              <Text style={styles.cardTitle}>Creative Journey</Text>
              <Text style={styles.body}>Current stage: {stage} of 4</Text>

              <View style={styles.timeline}>
                {PROJECT_STAGES.map((item, index) => {
                  const step = index + 1;
                  const complete = step <= stage;
                  const current = step === stage;

                  return (
                    <View key={item.key} style={styles.timelineRow}>
                      <View
                        style={[
                          styles.timelineCircle,
                          complete && styles.timelineActive,
                        ]}
                      >
                        {complete ? (
                          <Ionicons
                            name="checkmark"
                            color="#FFFFFF"
                            size={17}
                          />
                        ) : (
                          <Text style={styles.stepNumber}>{step}</Text>
                        )}
                      </View>

                      <View style={styles.timelineText}>
                        <Text style={styles.stageName}>{item.label}</Text>
                        <Text style={styles.stageDescription}>
                          {current
                            ? "Current project stage"
                            : step < stage
                              ? "Stage reached"
                              : "Upcoming stage"}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </Animated.View>

            <ProjectMilestones milestones={milestones} deliverables={deliverables} />
            <ChatPreview projectId={project.id} />

            <View style={styles.cta}>
              <Text style={styles.ctaTitle}>Need something else?</Text>
              <Text style={styles.body}>
                Have a new idea? Send our team another enquiry.
              </Text>

              <Pressable
                style={styles.ctaButton}
                onPress={() => router.push("/(tabs)/book")}
                accessibilityRole="button"
              >
                <Text style={styles.ctaButtonText}>START A NEW PROJECT</Text>
                <Ionicons
                  name="arrow-forward"
                  color="#111111"
                  size={18}
                />
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#222222",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 18,
    marginBottom: 28,
  },
  loading: { marginTop: 70 },
  section: {
    paddingHorizontal: 20,
    marginBottom: 25,
  },
  eyebrow: {
    color: "#FF0033",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.3,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 34,
    lineHeight: 42,
    fontWeight: "900",
    marginTop: 14,
  },
  red: { color: "#FF0033" },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#39212A",
    borderRadius: 25,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginTop: 18,
  },
  badgeText: {
    color: "#FF8198",
    fontSize: 12,
    fontWeight: "700",
  },
  date: {
    color: "#888888",
    fontSize: 12,
    marginTop: 16,
  },
  card: {
    marginHorizontal: 18,
    marginBottom: 20,
    padding: 22,
    backgroundColor: "#191919",
    borderRadius: 20,
  },
  cardTitle: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "800",
    marginTop: 12,
  },
  body: {
    color: "#AAAAAA",
    fontSize: 14,
    lineHeight: 24,
    marginTop: 15,
  },
  timeline: {
    marginTop: 28,
  },
  timelineRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
    gap: 15,
  },
  timelineCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#555555",
    backgroundColor: "#252525",
    alignItems: "center",
    justifyContent: "center",
  },
  timelineActive: {
    backgroundColor: "#FF0033",
    borderColor: "#FF0033",
  },
  stepNumber: {
    color: "#AAAAAA",
    fontSize: 13,
    fontWeight: "800",
  },
  timelineText: {
    flex: 1,
  },
  stageName: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  stageDescription: {
    color: "#999999",
    fontSize: 12,
    marginTop: 5,
  },
  retry: {
    color: "#FF647F",
    fontWeight: "800",
    marginTop: 18,
  },
  cta: {
    marginHorizontal: 18,
    marginTop: 10,
    backgroundColor: "#C90030",
    padding: 24,
    borderRadius: 20,
  },
  ctaTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
  },
  ctaButton: {
    marginTop: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    minHeight: 52,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ctaButtonText: {
    color: "#111111",
    fontSize: 12,
    fontWeight: "900",
  },
});
