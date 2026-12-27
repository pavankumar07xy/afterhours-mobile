import { getEntranceAnimation } from '../../lib/entrance-animation';
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeInUp,
} from 'react-native-reanimated';

import { theme } from '../../constants/theme';

type IconName =
  React.ComponentProps<typeof Ionicons>['name'];

const benefits: {
  icon: IconName;
  title: string;
  description: string;
}[] = [
  {
    icon: 'finger-print-outline',
    title: 'Distinct Identity',
    description: 'Make your brand recognizable.',
  },
  {
    icon: 'camera-outline',
    title: 'Creative Content',
    description: 'Visuals that spark interest.',
  },
  {
    icon: 'trending-up-outline',
    title: 'Digital Growth',
    description: 'Reach the right audience.',
  },
  {
    icon: 'layers-outline',
    title: 'One Creative Team',
    description: 'Strategy, design and delivery.',
  },
];

export default function WhyAfterHours() {
  return (
    <View style={styles.container}>
      <Animated.View
        entering={getEntranceAnimation(FadeInUp.duration(650))}
        style={styles.intro}
      >
        <Text style={styles.eyebrow}>
          THE AFTER HOURS DIFFERENCE
        </Text>

        <Text style={styles.heading}>
          Not just marketing.{"\n"}
          We build{" "}
          <Text style={styles.highlight}>
            brands.
          </Text>
        </Text>

        <Text style={styles.description}>
          Creative thinking meets digital execution.
          Everything your brand needs to stand out.
        </Text>
      </Animated.View>

      <View style={styles.grid}>
        {benefits.map((benefit, index) => (
          <Animated.View
            key={benefit.title}
            entering={getEntranceAnimation(FadeInUp
              .delay(index * 100)
              .duration(550))}
            style={styles.card}
          >
            <View style={styles.iconContainer}>
              <Ionicons
                name={benefit.icon}
                size={25}
                color={theme.colors.primary}
              />
            </View>

            <Text style={styles.cardTitle}>
              {benefit.title}
            </Text>

            <Text style={styles.cardDescription}>
              {benefit.description}
            </Text>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 30,
  },
  intro: {
    marginBottom: 24,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  heading: {
    color: theme.colors.white,
    fontSize: 31,
    fontWeight: '800',
    lineHeight: 39,
    marginTop: 14,
    letterSpacing: -0.7,
  },
  highlight: {
    color: theme.colors.primary,
  },
  description: {
    color: theme.colors.secondary,
    fontSize: 14,
    lineHeight: 23,
    marginTop: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '48%',
    flexGrow: 1,
    minHeight: 165,
    backgroundColor: theme.colors.surface,
    borderRadius: 17,
    padding: 16,
    justifyContent: 'flex-start',
  },
  iconContainer: {
    marginBottom: 18,
  },
  cardTitle: {
    color: theme.colors.white,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 20,
  },
  cardDescription: {
    color: theme.colors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },
});
