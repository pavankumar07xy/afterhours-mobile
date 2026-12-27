import { getEntranceAnimation } from '../../lib/entrance-animation';
import React from 'react';
import {
  View,
  Text,
  Pressable,
  ImageBackground,
  StyleSheet,
} from 'react-native';

import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import Animated, {
  FadeInUp,
} from 'react-native-reanimated';

import type { Service } from '../../data/services';
import { theme } from '../../constants/theme';

type Props = {
  service: Service;
  index: number;
};

export default function ServiceCard({
  service,
  index,
}: Props) {
  const openDetails = () => {
    router.push({
      pathname: '/service/[id]',
      params: { id: service.id },
    });
  };

  return (
    <Animated.View
      entering={getEntranceAnimation(FadeInUp
        .delay(Math.min(index, 4) * 100)
        .duration(500))}
      style={styles.wrapper}
    >
      <Pressable
        onPress={openDetails}
        accessibilityRole="button"
        accessibilityLabel={`Explore ${service.title}`}
        style={({ pressed }) => [
          styles.card,
          pressed && styles.pressed,
        ]}
      >
        <ImageBackground
          source={service.image}
          style={styles.image}
          resizeMode="cover"
        >
          <LinearGradient
            colors={[
              'rgba(0,0,0,0.02)',
              'rgba(0,0,0,0.15)',
              'rgba(0,0,0,0.95)',
            ]}
            locations={[0, 0.4, 1]}
            style={styles.gradient}
          >
            <View style={styles.topRow}>
              <Text style={styles.number}>
                {service.number} / {service.category.toUpperCase()}
              </Text>

              <View style={styles.arrowCircle}>
                <Ionicons
                  name="arrow-up-outline"
                  size={18}
                  color="#FFFFFF"
                />
              </View>
            </View>

            <View>
              <Text style={styles.title}>
                {service.title}
              </Text>

              <Text style={styles.tagline}>
                {service.tagline}
              </Text>
            </View>
          </LinearGradient>
        </ImageBackground>

        <View style={styles.bottom}>
          <Text
            style={styles.description}
            numberOfLines={2}
          >
            {service.description}
          </Text>

          <View style={styles.exploreRow}>
            <Text style={styles.exploreText}>
              EXPLORE SERVICE
            </Text>

            <Ionicons
              name="arrow-forward"
              size={17}
              color={theme.colors.primary}
            />
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 17,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 19,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.85,
  },
  image: {
    height: 245,
    width: '100%',
  },
  gradient: {
    flex: 1,
    padding: 18,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  number: {
    color: '#FF647F',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  arrowCircle: {
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  tagline: {
    color: '#EEEEEE',
    fontSize: 13,
    marginTop: 8,
  },
  bottom: {
    padding: 17,
  },
  description: {
    color: theme.colors.secondary,
    fontSize: 13,
    lineHeight: 21,
  },
  exploreRow: {
    marginTop: 17,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exploreText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
});
