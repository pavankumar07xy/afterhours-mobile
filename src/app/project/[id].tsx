import { getEntranceAnimation } from '../../lib/entrance-animation';
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  StyleSheet,
  Linking,
  Alert,
} from 'react-native';

import {
  router,
  useLocalSearchParams,
} from 'expo-router';

import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeInUp,
} from 'react-native-reanimated';

import { projects } from '../../data/projects';
import { theme } from '../../constants/theme';

export default function ProjectDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();

  const project = projects.find(
    (item) => item.id === id
  );

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/work');
    }
  };

  const openWebsite = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch (error: unknown) {
      console.error('Unable to open project website.', error);
      Alert.alert(
        'Unable to open website',
        'Please try again later.'
      );
    }
  };

  if (!project) {
    return (
      <View
        style={[
          styles.container,
          styles.notFound,
          { paddingTop: insets.top },
        ]}
      >
        <Text style={styles.title}>
          Project not found.
        </Text>

        <Pressable
          onPress={goBack}
          accessibilityRole="button"
        >
          <Text style={styles.backLink}>
            Back to portfolio
          </Text>
        </Pressable>
      </View>
    );
  }

  const website = project.website;

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 40,
        }}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={goBack}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons
              name="arrow-back"
              size={22}
              color="#FFFFFF"
            />
          </Pressable>

          <Text style={styles.topLabel}>
            PROJECT / {project.number}
          </Text>
        </View>

        <Animated.View
          entering={getEntranceAnimation(FadeInUp.duration(550))}
          style={styles.intro}
        >
          <Text style={styles.eyebrow}>
            {project.category.toUpperCase()} / {project.sector.toUpperCase()}
          </Text>

          <Text style={styles.title}>
            {project.title}
            <Text style={styles.redDot}>.</Text>
          </Text>

          <Text style={styles.subtitle}>
            {project.summary}
          </Text>
        </Animated.View>

        <Animated.View
          entering={getEntranceAnimation(FadeInUp.delay(100).duration(550))}
        >
          <Image
            source={project.image}
            resizeMode="cover"
            style={styles.heroImage}
          />
        </Animated.View>

        <Animated.View
          entering={getEntranceAnimation(FadeInUp.delay(150).duration(550))}
          style={styles.section}
        >
          <Text style={styles.eyebrow}>
            THE PROJECT
          </Text>

          <Text style={styles.sectionTitle}>
            Project Overview
          </Text>

          <Text style={styles.body}>
            {project.overview}
          </Text>
        </Animated.View>

        <View style={styles.section}>
          <Text style={styles.eyebrow}>
            PROJECT FEATURES
          </Text>

          <Text style={styles.sectionTitle}>
            Key Highlights
          </Text>

          <View style={styles.highlights}>
            {project.highlights.map((highlight, index) => (
              <View
                key={highlight}
                style={[
                  styles.highlightRow,
                  index === project.highlights.length - 1 &&
                    styles.lastHighlight,
                ]}
              >
                <Text style={styles.highlightNumber}>
                  {String(index + 1).padStart(2, '0')}
                </Text>

                <Text style={styles.highlightText}>
                  {highlight}
                </Text>

                <Ionicons
                  name="checkmark"
                  size={18}
                  color={theme.colors.primary}
                />
              </View>
            ))}
          </View>
        </View>

        {website && (
          <Pressable
            style={styles.websiteButton}
            onPress={() => openWebsite(website)}
            accessibilityRole="link"
            accessibilityLabel={`Visit ${project.title} website`}
          >
            <Text style={styles.websiteText}>
              VISIT PROJECT WEBSITE
            </Text>

            <Ionicons
              name="open-outline"
              size={20}
              color="#FFFFFF"
            />
          </Pressable>
        )}

        <View style={styles.cta}>
          <Text style={styles.ctaEyebrow}>
            LET&apos;S COLLABORATE
          </Text>

          <Text style={styles.ctaTitle}>
            Inspired by this project?
          </Text>

          <Text style={styles.ctaDescription}>
            Let&apos;s discuss what we can create for your brand.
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
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  notFound: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
  },
  topBar: {
    paddingHorizontal: 18,
    marginBottom: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#202020',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topLabel: {
    color: theme.colors.secondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
  },
  intro: {
    paddingHorizontal: 20,
    paddingBottom: 25,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 37,
    lineHeight: 44,
    fontWeight: '900',
    letterSpacing: -1,
    marginTop: 13,
  },
  redDot: {
    color: theme.colors.primary,
  },
  subtitle: {
    color: theme.colors.secondary,
    fontSize: 14,
    marginTop: 12,
  },
  heroImage: {
    width: '100%',
    height: 270,
    backgroundColor: '#202020',
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 35,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
    marginTop: 13,
  },
  body: {
    color: theme.colors.secondary,
    fontSize: 15,
    lineHeight: 26,
    marginTop: 17,
  },
  highlights: {
    marginTop: 20,
    paddingHorizontal: 15,
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
  },
  highlightRow: {
    minHeight: 65,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#444444',
  },
  lastHighlight: {
    borderBottomWidth: 0,
  },
  highlightNumber: {
    color: theme.colors.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  highlightText: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  websiteButton: {
    marginHorizontal: 18,
    marginTop: 30,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: 12,
    minHeight: 55,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  websiteText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  backLink: {
    color: theme.colors.primary,
    fontSize: 15,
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
    letterSpacing: 1.3,
  },
  ctaTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '900',
    lineHeight: 33,
    marginTop: 15,
  },
  ctaDescription: {
    color: '#FFE0E7',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 12,
  },
  ctaButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    minHeight: 54,
    marginTop: 22,
    paddingHorizontal: 17,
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
