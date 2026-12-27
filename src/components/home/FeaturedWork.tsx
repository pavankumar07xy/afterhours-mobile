import { getEntranceAnimation } from '../../lib/entrance-animation';
import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';

import { theme } from '../../constants/theme';

const spotlights = [
  {
    label: 'BRAND IDENTITY',
    title: 'Make your first impression count.',
    image: require('../../../assets/images/service-branding.jpg'),
  },
  {
    label: 'FOOD CONTENT',
    title: 'Give them something to talk about.',
    image: require('../../../assets/images/service-content.jpg'),
  },
];

export default function FeaturedWork() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>MADE FOR HOSPITALITY</Text>
          <Text style={styles.heading}>Featured Work</Text>
          <Text style={styles.subtitle}>
            A closer look at the details that make a brand stand out.
          </Text>
        </View>
        <Ionicons name="sparkles-outline" size={22} color={theme.colors.primary} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cards}>
        {spotlights.map((spotlight, index) => (
          <Animated.View
            key={spotlight.label}
            entering={getEntranceAnimation(FadeInRight.delay(index * 100).duration(500))}>
            <Pressable
              style={styles.card}
              onPress={() => router.push('/(tabs)/work')}
              accessibilityRole="button"
              accessibilityLabel={`Explore work: ${spotlight.label}`}>
              <ImageBackground
                source={spotlight.image}
                style={styles.image}
                imageStyle={styles.imageRadius}
                resizeMode="cover">
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.82)']}
                  style={styles.overlay}>
                  <Text style={styles.cardLabel}>{spotlight.label}</Text>
                  <Text style={styles.cardTitle}>{spotlight.title}</Text>
                  <View style={styles.cardLink}>
                    <Text style={styles.cardLinkText}>EXPLORE</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={14}
                      color={theme.colors.white}
                    />
                  </View>
                </LinearGradient>
              </ImageBackground>
            </Pressable>
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
    marginBottom: 34,
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerCopy: {
    flex: 1,
    paddingRight: 12,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 7,
  },
  heading: {
    color: theme.colors.white,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: theme.colors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
  },
  cards: {
    paddingHorizontal: 18,
    gap: 12,
  },
  card: {
    width: 270,
    height: 220,
    borderRadius: theme.radius.medium,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
  },
  image: {
    flex: 1,
  },
  imageRadius: {
    borderRadius: theme.radius.medium,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 17,
  },
  cardLabel: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  cardTitle: {
    color: theme.colors.white,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    marginTop: 6,
  },
  cardLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 11,
  },
  cardLinkText: {
    color: theme.colors.white,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
