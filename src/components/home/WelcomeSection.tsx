import { getEntranceAnimation } from '../../lib/entrance-animation';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { theme } from '../../constants/theme';

export default function WelcomeSection() {
  return (
    <Animated.View
      entering={getEntranceAnimation(FadeInDown.duration(650))}
      style={styles.container}>
      <Text style={styles.greeting}>
        Welcome to After Hours
        <Text style={styles.spark}> ✦</Text>
      </Text>

      <Text style={styles.headline}>
        Your brand{'\n'}
        deserves to{'\n'}
        <Text style={styles.highlight}>stand out.</Text>
      </Text>

      <Text style={styles.description}>
        Creative branding and digital marketing for ambitious restaurants and
        cafés.
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 26,
  },
  greeting: {
    color: theme.colors.secondary,
    fontSize: 15,
    marginBottom: 14,
  },
  spark: {
    color: theme.colors.primary,
  },
  headline: {
    color: theme.colors.white,
    fontSize: 36,
    fontWeight: '800',
    lineHeight: 45,
    letterSpacing: -1,
  },
  highlight: {
    color: theme.colors.primary,
  },
  description: {
    color: theme.colors.secondary,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 15,
  },
});
