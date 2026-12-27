import { getEntranceAnimation } from '../../lib/entrance-animation';
import React, { useEffect, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInRight } from 'react-native-reanimated';
import {
  AccessibilityInfo,
  ImageBackground,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { theme } from '../../constants/theme';

const services = [
  {
    id: '01',
    category: 'BRANDING',
    title: 'Café Branding',
    description: 'Identity that stands out',
    image: require('../../../assets/images/service-branding.jpg'),
  },
  {
    id: '02',
    category: 'CONTENT',
    title: 'Food Content',
    description: 'Photography & reels',
    image: require('../../../assets/images/service-content.jpg'),
  },
  {
    id: '03',
    category: 'GROWTH',
    title: 'Digital Growth',
    description: 'Ads & social media',
    image: require('../../../assets/images/service-marketing.jpg'),
  },
  {
    id: '04',
    category: 'DIGITAL',
    title: 'Websites',
    description: 'Digital experiences',
    image: require('../../../assets/images/service-websites.jpg'),
  },
] as const;

const CARD_WIDTH = 185;
const CARD_GAP = 12;
const CARD_INTERVAL = CARD_WIDTH + CARD_GAP;

export default function ExpertiseCards() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const indexRef = useRef(0);

  useEffect(() => {
    let mounted = true;
    const checkMotion = async () => {
      const enabled = await AccessibilityInfo.isReduceMotionEnabled();
      if (mounted) setReduceMotion(enabled);
    };

    void checkMotion();
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion
    );

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (isInteracting || reduceMotion || viewportWidth === 0) return;

    const interval = setInterval(() => {
      const next = (indexRef.current + 1) % services.length;
      scrollRef.current?.scrollTo({
        x: next * CARD_INTERVAL,
        animated: next !== 0,
      });
      indexRef.current = next;
      setActiveIndex(next);
    }, 5000);

    return () => clearInterval(interval);
  }, [isInteracting, reduceMotion, viewportWidth]);

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.max(
      0,
      Math.min(
        services.length - 1,
        Math.round(event.nativeEvent.contentOffset.x / CARD_INTERVAL)
      )
    );
    indexRef.current = index;
    setActiveIndex(index);
    setIsInteracting(false);
  };

  const goToCard = (index: number) => {
    indexRef.current = index;
    setActiveIndex(index);
    setIsInteracting(true);
    scrollRef.current?.scrollTo({
      x: index * CARD_INTERVAL,
      animated: !reduceMotion,
    });

    if (index === activeIndex || reduceMotion) setIsInteracting(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.heading}>Discover Our Expertise</Text>
          <Text style={styles.subtitle}>
            Everything your restaurant brand needs.
          </Text>
        </View>

        <Text style={styles.counter}>
          {String(activeIndex + 1).padStart(2, '0')}
          {' / '}
          {String(services.length).padStart(2, '0')}
        </Text>

        <Pressable
          onPress={() => router.push('/(tabs)/services')}
          accessibilityRole="button"
          accessibilityLabel="View all services">
          <Ionicons
            name="arrow-forward"
            size={23}
            color={theme.colors.primary}
          />
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        onLayout={({ nativeEvent }) => {
          setViewportWidth(nativeEvent.layout.width);
        }}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingRight: Math.max(
              18,
              viewportWidth - CARD_WIDTH - CARD_GAP
            ),
          },
        ]}
        snapToInterval={CARD_INTERVAL}
        snapToAlignment="start"
        decelerationRate="fast"
        onScrollBeginDrag={() => setIsInteracting(true)}
        onMomentumScrollEnd={onScrollEnd}
        onScrollEndDrag={(event) => {
          if (!event.nativeEvent.velocity?.x) onScrollEnd(event);
        }}
        accessibilityLabel="Explore our expertise">
        {services.map((service, index) => (
          <Animated.View
            key={service.id}
            entering={getEntranceAnimation(FadeInRight.delay(index * 100).duration(550))}>
            <Pressable
              style={styles.card}
              onPress={() => router.push('/(tabs)/services')}
              accessibilityRole="button"
              accessibilityLabel={`Explore ${service.title}`}>
              <ImageBackground
                source={service.image}
                style={styles.image}
                imageStyle={styles.imageRadius}
                resizeMode="cover">
                <LinearGradient
                  colors={[
                    'transparent',
                    'rgba(0,0,0,0.25)',
                    'rgba(0,0,0,0.95)',
                  ]}
                  locations={[0, 0.45, 1]}
                  style={styles.overlay}>
                  <View style={styles.cardContent}>
                    <Text style={styles.category}>
                      {service.id} / {service.category}
                    </Text>
                    <Text style={styles.cardTitle}>{service.title}</Text>
                    <Text style={styles.description}>
                      {service.description}
                    </Text>
                  </View>
                </LinearGradient>
              </ImageBackground>
            </Pressable>
          </Animated.View>
        ))}
      </ScrollView>

      <View style={styles.pagination}>
        {services.map((service, index) => (
          <Pressable
            key={service.id}
            onPress={() => goToCard(index)}
            accessibilityRole="button"
            accessibilityLabel={`Show expertise ${index + 1}`}
            accessibilityState={{ selected: activeIndex === index }}
            hitSlop={10}
            style={[styles.dot, activeIndex === index && styles.activeDot]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 35,
    marginBottom: 30,
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerCopy: {
    flex: 1,
  },
  heading: {
    color: theme.colors.white,
    fontSize: 21,
    fontWeight: '800',
  },
  counter: {
    color: theme.colors.secondary,
    fontSize: 12,
    letterSpacing: 1,
  },
  subtitle: {
    color: theme.colors.secondary,
    fontSize: 12,
    marginTop: 7,
  },
  scrollContent: {
    paddingHorizontal: 18,
    gap: 12,
    paddingBottom: 5,
  },
  card: {
    width: CARD_WIDTH,
    height: 285,
    borderRadius: 17,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageRadius: {
    borderRadius: 17,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  cardContent: {
    padding: 14,
  },
  category: {
    color: '#FF4D6D',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
    marginTop: 8,
  },
  description: {
    color: '#D0D0D0',
    fontSize: 11,
    marginTop: 6,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 7,
  },
  dot: {
    width: 7,
    height: 5,
    borderRadius: 4,
    backgroundColor: '#454545',
  },
  activeDot: {
    width: 24,
    backgroundColor: theme.colors.primary,
  },
});
