import { getEntranceAnimation } from '../../lib/entrance-animation';
import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';

import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import Animated, {
  FadeInUp,
} from 'react-native-reanimated';

import { theme } from '../../constants/theme';

export default function ProjectCTA() {
  const openBooking = () => {
    router.push('/(tabs)/book');
  };

  const openServices = () => {
    router.push('/(tabs)/services');
  };

  return (
    <View style={styles.container}>
      <Animated.View
        entering={getEntranceAnimation(FadeInUp.duration(700))}
        style={styles.ctaCard}
      >
        <View style={styles.decorativeCircle} />

        <Text style={styles.eyebrow}>
          LET&apos;S CREATE SOMETHING GREAT
        </Text>

        <Text style={styles.heading}>
          Your next big{"\n"}
          brand starts{"\n"}
          here.
        </Text>

        <Text style={styles.description}>
          Have an idea? Let&apos;s turn it into
          something people remember.
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.pressed,
          ]}
          onPress={openBooking}
          accessibilityRole="button"
          accessibilityLabel="Start your project"
        >
          <Text style={styles.primaryButtonText}>
            START YOUR PROJECT
          </Text>

          <Ionicons
            name="arrow-forward"
            size={21}
            color="#111111"
          />
        </Pressable>

        <Pressable
          style={styles.secondaryButton}
          onPress={openServices}
          accessibilityRole="button"
          accessibilityLabel="Explore our services"
        >
          <Text style={styles.secondaryText}>
            Explore Our Services
          </Text>

          <Ionicons
            name="arrow-up-outline"
            size={16}
            color="#FFFFFF"
          />
        </Pressable>
      </Animated.View>

      <View style={styles.footer}>
        <View>
          <Text style={styles.brand}>
            AFTER HOURS
            <Text style={styles.brandDot}>.</Text>
          </Text>

          <Text style={styles.tagline}>
            BRANDING · DIGITAL · CREATIVE
          </Text>
        </View>

        <Text style={styles.copyright}>
          © {new Date().getFullYear()}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 30,
  },
  ctaCard: {
    backgroundColor: '#C90030',
    borderRadius: 22,
    padding: 25,
    overflow: 'hidden',
    position: 'relative',
  },
  decorativeCircle: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.17)',
    right: -90,
    top: -80,
  },
  eyebrow: {
    color: '#FFE0E7',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
    letterSpacing: -1,
    marginTop: 20,
  },
  description: {
    color: '#FFE0E7',
    fontSize: 14,
    lineHeight: 23,
    marginTop: 16,
    marginBottom: 25,
    maxWidth: 260,
  },
  primaryButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    minHeight: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  primaryButtonText: {
    color: '#111111',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingVertical: 15,
    marginTop: 7,
  },
  secondaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
  footer: {
    paddingTop: 34,
    paddingHorizontal: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    color: theme.colors.white,
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 1,
  },
  brandDot: {
    color: theme.colors.primary,
  },
  tagline: {
    color: theme.colors.secondary,
    fontSize: 9,
    letterSpacing: 1.3,
    marginTop: 6,
  },
  copyright: {
    color: theme.colors.secondary,
    fontSize: 11,
  },
});
