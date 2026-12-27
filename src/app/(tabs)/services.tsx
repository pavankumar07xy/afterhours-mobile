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

import ServiceFilters from '../../components/services/ServiceFilters';
import ServiceCard from '../../components/services/ServiceCard';

import {
  services,
  type ServiceFilter,
} from '../../data/services';

import { theme } from '../../constants/theme';

export default function ServicesScreen() {
  const insets = useSafeAreaInsets();

  const [selectedFilter, setSelectedFilter] =
    useState<ServiceFilter>('All');

  const filteredServices = useMemo(() => {
    if (selectedFilter === 'All') {
      return services;
    }

    return services.filter(
      (service) => service.category === selectedFilter
    );
  }, [selectedFilter]);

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
            AFTER HOURS / WHAT WE DO
          </Text>

          <Text style={styles.heading}>
            Our Services
            <Text style={styles.redDot}>.</Text>
          </Text>

          <Text style={styles.subtitle}>
            Everything your brand needs to stand out.
          </Text>
        </Animated.View>

        <Animated.View
          entering={getEntranceAnimation(FadeInDown.delay(100).duration(650))}
          style={styles.hero}
        >
          <View style={styles.heroDecoration} />

          <Text style={styles.heroEyebrow}>
            CREATIVE · DIGITAL · GROWTH
          </Text>

          <Text style={styles.heroTitle}>
            We don&apos;t just make
            {'\n'}brands look good.
            {'\n'}We make them
            {'\n'}memorable.
          </Text>

          <Text style={styles.heroDescription}>
            From the first idea to the final launch.
          </Text>
        </Animated.View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            What We Do
          </Text>

          <Text style={styles.serviceCount}>
            {filteredServices.length} SERVICES
          </Text>
        </View>

        <ServiceFilters
          selected={selectedFilter}
          onSelect={setSelectedFilter}
        />

        <View style={styles.cards}>
          {filteredServices.map((service, index) => (
            <ServiceCard
              key={service.id}
              service={service}
              index={index}
            />
          ))}
        </View>

        <View style={styles.cta}>
          <Text style={styles.ctaEyebrow}>
            LET&apos;S WORK TOGETHER
          </Text>

          <Text style={styles.ctaTitle}>
            Have a project in mind?
          </Text>

          <Text style={styles.ctaDescription}>
            Tell us your idea. We&apos;ll help shape
            the next steps.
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
              size={19}
              color="#FFFFFF"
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
    fontSize: 37,
    fontWeight: '900',
    marginTop: 13,
    letterSpacing: -1,
  },
  redDot: {
    color: theme.colors.primary,
  },
  subtitle: {
    color: theme.colors.secondary,
    fontSize: 14,
    marginTop: 9,
    lineHeight: 22,
  },
  hero: {
    backgroundColor: '#BE002C',
    marginHorizontal: 18,
    padding: 23,
    borderRadius: 20,
    overflow: 'hidden',
  },
  heroDecoration: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    right: -80,
    top: -70,
  },
  heroEyebrow: {
    color: '#FFE0E7',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '900',
    lineHeight: 35,
    marginTop: 20,
  },
  heroDescription: {
    color: '#FFE0E7',
    fontSize: 13,
    marginTop: 17,
  },
  sectionHeader: {
    paddingHorizontal: 20,
    marginTop: 34,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  serviceCount: {
    color: theme.colors.secondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  cards: {
    paddingHorizontal: 18,
    marginTop: 18,
  },
  cta: {
    marginHorizontal: 18,
    marginTop: 15,
    backgroundColor: '#1C1C1C',
    borderRadius: 20,
    padding: 23,
    borderWidth: 1,
    borderColor: '#303030',
  },
  ctaEyebrow: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  ctaTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
    marginTop: 13,
  },
  ctaDescription: {
    color: theme.colors.secondary,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 11,
  },
  ctaButton: {
    backgroundColor: theme.colors.primary,
    marginTop: 23,
    borderRadius: 12,
    minHeight: 53,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
