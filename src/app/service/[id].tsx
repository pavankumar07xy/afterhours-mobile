import { getEntranceAnimation } from '../../lib/entrance-animation';
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  ImageBackground,
  Pressable,
  StyleSheet,
} from 'react-native';

import {
  router,
  useLocalSearchParams,
} from 'expo-router';

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Animated, {
  FadeInUp,
} from 'react-native-reanimated';

import { services } from '../../data/services';
import { theme } from '../../constants/theme';

export default function ServiceDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();

  const service = services.find(
    (item) => item.id === id
  );

  if (!service) {
    return (
      <View
        style={[
          styles.container,
          styles.notFound,
          { paddingTop: insets.top },
        ]}
      >
        <Text style={styles.notFoundText}>
          Service not found.
        </Text>

        <Pressable
          onPress={() => router.replace('/(tabs)/services')}
          accessibilityRole="button"
        >
          <Text style={styles.backLink}>
            Back to Services
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: insets.bottom + 35,
        }}
      >
        <ImageBackground
          source={service.image}
          style={[styles.hero, { paddingTop: insets.top + 10 }]}
          resizeMode="cover"
        >
          <LinearGradient
            colors={[
              'rgba(0,0,0,0.65)',
              'rgba(0,0,0,0.1)',
              '#080808',
            ]}
            style={styles.heroOverlay}
          >
            <Pressable
              style={styles.backButton}
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/(tabs)/services');
                }
              }}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons
                name="arrow-back"
                size={22}
                color="#FFFFFF"
              />
            </Pressable>

            <View>
              <Text style={styles.category}>
                {service.number} / {service.category.toUpperCase()}
              </Text>

              <Text style={styles.title}>
                {service.title}
              </Text>

              <Text style={styles.tagline}>
                {service.tagline}
              </Text>
            </View>
          </LinearGradient>
        </ImageBackground>

        <Animated.View
          entering={getEntranceAnimation(FadeInUp.duration(550))}
          style={styles.section}
        >
          <Text style={styles.eyebrow}>
            WHAT WE CREATE
          </Text>

          <Text style={styles.sectionTitle}>
            Built around your brand.
          </Text>

          <Text style={styles.description}>
            {service.description}
          </Text>
        </Animated.View>

        <Animated.View
          entering={getEntranceAnimation(FadeInUp.delay(100).duration(550))}
          style={styles.section}
        >
          <Text style={styles.eyebrow}>
            OUR SERVICES
          </Text>

          <Text style={styles.sectionTitle}>
            What&apos;s included
          </Text>

          <View style={styles.deliverables}>
            {service.deliverables.map((item, index) => (
              <View
                key={item}
                style={[
                  styles.deliverable,
                  index === service.deliverables.length - 1 &&
                    styles.lastDeliverable,
                ]}
              >
                <Text style={styles.deliverableNumber}>
                  {String(index + 1).padStart(2, '0')}
                </Text>

                <Text style={styles.deliverableText}>
                  {item}
                </Text>

                <Ionicons
                  name="checkmark"
                  size={19}
                  color={theme.colors.primary}
                />
              </View>
            ))}
          </View>
        </Animated.View>

        <View style={styles.cta}>
          <Text style={styles.ctaEyebrow}>
            LET&apos;S GET STARTED
          </Text>

          <Text style={styles.ctaTitle}>
            Let&apos;s create something memorable.
          </Text>

          <Text style={styles.ctaDescription}>
            Tell us what you&apos;re building,
            and we&apos;ll discuss the possibilities.
          </Text>

          <Pressable
            style={styles.ctaButton}
            onPress={() => router.push('/(tabs)/book')}
            accessibilityRole="button"
            accessibilityLabel="Enquire about this service"
          >
            <Text style={styles.ctaButtonText}>
              ENQUIRE NOW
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
    gap: 18,
  },
  notFoundText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  backLink: {
    color: theme.colors.primary,
    fontSize: 15,
  },
  hero: {
    height: 400,
  },
  heroOverlay: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 28,
    justifyContent: 'space-between',
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  category: {
    color: '#FF647F',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
    marginTop: 12,
    letterSpacing: -1,
  },
  tagline: {
    color: '#DDDDDD',
    fontSize: 15,
    marginTop: 10,
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 30,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
    marginTop: 13,
  },
  description: {
    color: theme.colors.secondary,
    fontSize: 15,
    lineHeight: 25,
    marginTop: 14,
  },
  deliverables: {
    marginTop: 18,
    backgroundColor: '#181818',
    borderRadius: 17,
    paddingHorizontal: 16,
  },
  deliverable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    minHeight: 62,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#444444',
  },
  lastDeliverable: {
    borderBottomWidth: 0,
  },
  deliverableNumber: {
    color: theme.colors.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  deliverableText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  cta: {
    marginHorizontal: 18,
    marginTop: 38,
    padding: 24,
    backgroundColor: '#C90030',
    borderRadius: 20,
  },
  ctaEyebrow: {
    color: '#FFE0E7',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  ctaTitle: {
    color: '#FFFFFF',
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '900',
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
    paddingHorizontal: 17,
    minHeight: 54,
    marginTop: 22,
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
