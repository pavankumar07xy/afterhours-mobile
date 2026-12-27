import { getEntranceAnimation } from '../../lib/entrance-animation';
import React from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
} from 'react-native';

import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeInUp,
} from 'react-native-reanimated';

import type { Project } from '../../data/projects';
import { theme } from '../../constants/theme';

type Props = {
  project: Project;
  index: number;
  featured?: boolean;
};

export default function ProjectCard({
  project,
  index,
  featured = false,
}: Props) {
  const openProject = () => {
    router.push({
      pathname: '/project/[id]',
      params: { id: project.id },
    });
  };

  return (
    <Animated.View
      entering={getEntranceAnimation(FadeInUp
        .delay(Math.min(index, 4) * 100)
        .duration(550))}
      style={featured ? styles.featuredWrapper : styles.wrapper}
    >
      <Pressable
        onPress={openProject}
        accessibilityRole="button"
        accessibilityLabel={`View ${project.title} case study`}
        style={({ pressed }) => [
          styles.card,
          pressed && styles.pressed,
        ]}
      >
        <Image
          source={project.image}
          resizeMode="cover"
          style={[
            styles.image,
            featured ? styles.featuredImage : styles.smallImage,
          ]}
        />

        <View style={styles.content}>
          <View style={styles.categoryRow}>
            <Text style={styles.category} numberOfLines={1}>
              {project.number} / {project.category.toUpperCase()}
            </Text>

            <Ionicons
              name="arrow-up-outline"
              size={featured ? 20 : 17}
              color="#FFFFFF"
            />
          </View>

          <Text
            style={[
              styles.title,
              featured && styles.featuredTitle,
            ]}
            numberOfLines={2}
          >
            {project.title}
          </Text>

          <Text style={styles.summary} numberOfLines={2}>
            {project.summary}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '48%',
    minWidth: 0,
  },
  featuredWrapper: {
    width: '100%',
  },
  card: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: 17,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.82,
  },
  image: {
    width: '100%',
    backgroundColor: '#292929',
  },
  featuredImage: {
    height: 225,
  },
  smallImage: {
    height: 165,
  },
  content: {
    padding: 14,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  category: {
    flex: 1,
    color: theme.colors.primary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 12,
    lineHeight: 22,
  },
  featuredTitle: {
    fontSize: 24,
    lineHeight: 30,
  },
  summary: {
    color: theme.colors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
  },
});
