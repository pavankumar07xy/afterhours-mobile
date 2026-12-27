import { getEntranceAnimation } from '../../lib/entrance-animation';
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';

import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeInDown,
} from 'react-native-reanimated';

import ProjectCard from '../../components/work/ProjectCard';

import {
  projects,
  projectCategories,
  type ProjectFilter,
} from '../../data/projects';

import { theme } from '../../constants/theme';

export default function WorkScreen() {
  const insets = useSafeAreaInsets();

  const [filter, setFilter] =
    useState<ProjectFilter>('All');

  const visibleProjects = useMemo(() => {
    if (filter === 'All') return projects;

    return projects.filter(
      (project) => project.category === filter
    );
  }, [filter]);

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: 55,
        }}
      >
        <Animated.View
          entering={getEntranceAnimation(FadeInDown.duration(600))}
          style={styles.header}
        >
          <Text style={styles.eyebrow}>
            AFTER HOURS / PORTFOLIO
          </Text>

          <Text style={styles.heading}>
            Selected{' '}
            <Text style={styles.redText}>Work.</Text>
          </Text>

          <Text style={styles.subtitle}>
            Thoughtful design. Memorable digital experiences.
          </Text>
        </Animated.View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {projectCategories.map((category) => {
            const active = filter === category;

            return (
              <Pressable
                key={category}
                onPress={() => setFilter(category)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  styles.filter,
                  active && styles.activeFilter,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.activeFilterText,
                  ]}
                >
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>
            Explore Projects
          </Text>

          <Text style={styles.count}>
            {visibleProjects.length} PROJECTS
          </Text>
        </View>

        {visibleProjects.length > 0 ? (
          <View style={styles.projects}>
            {visibleProjects.map((project, index) => (
              <ProjectCard
                key={project.id}
                project={project}
                index={index}
                featured={index === 0}
              />
            ))}
          </View>
        ) : (
          <View style={styles.empty}>
            <Ionicons
              name="images-outline"
              size={30}
              color={theme.colors.primary}
            />

            <Text style={styles.emptyTitle}>
              No projects in this category yet.
            </Text>

            <Text style={styles.emptyText}>
              Explore our other selected work.
            </Text>

            <Pressable
              onPress={() => setFilter('All')}
              accessibilityRole="button"
            >
              <Text style={styles.showAll}>
                SHOW ALL PROJECTS
              </Text>
            </Pressable>
          </View>
        )}

        <Animated.View
          entering={getEntranceAnimation(FadeInDown.delay(150).duration(550))}
          style={styles.cta}
        >
          <Text style={styles.ctaEyebrow}>
            YOUR PROJECT COULD BE NEXT
          </Text>

          <Text style={styles.ctaTitle}>
            Let&apos;s create something remarkable.
          </Text>

          <Text style={styles.ctaDescription}>
            Have a brand, website or campaign in mind?
            Let&apos;s talk about it.
          </Text>

          <Pressable
            style={styles.ctaButton}
            onPress={() => router.push('/(tabs)/book')}
            accessibilityRole="button"
            accessibilityLabel="Start your project"
          >
            <Text style={styles.ctaButtonText}>
              START YOUR PROJECT
            </Text>

            <Ionicons
              name="arrow-forward"
              size={20}
              color="#111111"
            />
          </Pressable>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 25,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: -1,
    marginTop: 14,
  },
  redText: {
    color: theme.colors.primary,
  },
  subtitle: {
    color: theme.colors.secondary,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 9,
  },
  filters: {
    paddingHorizontal: 18,
    gap: 9,
    paddingBottom: 12,
  },
  filter: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 25,
    backgroundColor: '#202020',
    borderWidth: 1,
    borderColor: '#303030',
  },
  activeFilter: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterText: {
    color: '#BBBBBB',
    fontSize: 12,
    fontWeight: '700',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  sectionHeading: {
    paddingHorizontal: 20,
    marginTop: 22,
    marginBottom: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
  },
  count: {
    color: theme.colors.secondary,
    fontSize: 10,
    fontWeight: '700',
  },
  projects: {
    paddingHorizontal: 18,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  empty: {
    marginHorizontal: 18,
    padding: 30,
    backgroundColor: theme.colors.surface,
    borderRadius: 18,
    alignItems: 'center',
    gap: 12,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyText: {
    color: theme.colors.secondary,
    fontSize: 12,
    textAlign: 'center',
  },
  showAll: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 8,
  },
  cta: {
    marginHorizontal: 18,
    marginTop: 32,
    backgroundColor: '#C90030',
    borderRadius: 20,
    padding: 24,
  },
  ctaEyebrow: {
    color: '#FFE0E7',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  ctaTitle: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '900',
    lineHeight: 35,
    marginTop: 17,
  },
  ctaDescription: {
    color: '#FFE0E7',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 13,
  },
  ctaButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    minHeight: 54,
    paddingHorizontal: 16,
    marginTop: 23,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ctaButtonText: {
    color: '#111111',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
