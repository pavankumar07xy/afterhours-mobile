import React, { useEffect, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  AccessibilityInfo,
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { theme } from '../../constants/theme';

const banners = [
  {
    id: '1',
    category: '01 / BRAND IDENTITY',
    title: 'Make your café\nunforgettable.',
    description: "A brand they'll remember.",
    background: '#D50032',
    icon: 'sparkles-outline',
    image: require('../../../assets/images/promo-branding.jpg'),
  },
  {
    id: '2',
    category: '02 / CONTENT CREATION',
    title: 'Content worth\ncraving.',
    description: 'Make every scroll count.',
    background: '#222222',
    icon: 'camera-outline',
    image: require('../../../assets/images/promo-content.jpg'),
  },
  {
    id: '3',
    category: '03 / DIGITAL GROWTH',
    title: 'Turn views into\nvisitors.',
    description: 'Reach your next customer.',
    background: '#A50029',
    icon: 'trending-up-outline',
    image: require('../../../assets/images/promo-growth.jpg'),
  },
  {
    id: '4',
    category: '04 / WEB & DIGITAL',
    title: 'Your restaurant.\nEverywhere.',
    description: 'Build your digital presence.',
    background: '#292929',
    icon: 'globe-outline',
    image: require('../../../assets/images/promo-websites.jpg'),
  },
] as const;

type Banner = (typeof banners)[number];

export default function PromoCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(0);
  const listRef = useRef<FlatList<Banner>>(null);
  const indexRef = useRef(0);
  const cardWidth = Math.max(1, viewportWidth);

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
      const next = (indexRef.current + 1) % banners.length;
      listRef.current?.scrollToOffset({
        offset: next * cardWidth,
        animated: next !== 0,
      });
      indexRef.current = next;
      setActiveIndex(next);
    }, 5000);

    return () => clearInterval(interval);
  }, [cardWidth, isInteracting, reduceMotion, viewportWidth]);

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.max(
      0,
      Math.min(
        banners.length - 1,
        Math.round(event.nativeEvent.contentOffset.x / cardWidth)
      )
    );

    indexRef.current = index;
    setActiveIndex(index);
    setIsInteracting(false);
  };

  const goToSlide = (index: number) => {
    indexRef.current = index;
    setActiveIndex(index);
    setIsInteracting(true);
    listRef.current?.scrollToOffset({
      offset: index * cardWidth,
      animated: !reduceMotion,
    });

    if (index === activeIndex || reduceMotion) setIsInteracting(false);
  };

  const renderBanner = ({ item }: { item: Banner }) => (
    <View style={{ width: cardWidth }}>
      <View style={[styles.banner, { backgroundColor: item.background }]}>
        <View style={styles.textContent}>
          <Text style={styles.category}>{item.category}</Text>
          <Text style={styles.title} adjustsFontSizeToFit minimumFontScale={0.8}>
            {item.title}
          </Text>
          <Text style={styles.description}>{item.description}</Text>
          <Pressable
            style={styles.exploreButton}
            onPress={() => router.push('/(tabs)/services')}
            accessibilityRole="button"
            accessibilityLabel={`Explore ${item.category}`}>
            <Text style={styles.exploreText}>EXPLORE</Text>
            <Ionicons name="arrow-forward" size={15} color={theme.colors.white} />
          </Pressable>
        </View>

        {item.image ? (
          <Image
            source={item.image}
            style={styles.bannerPhoto}
            resizeMode="cover"
            accessible={false}
          />
        ) : (
          <View style={styles.bannerImage} accessible={false}>
            <View style={styles.imageMark}>
              <Ionicons name={item.icon} size={34} color="#FFFFFF" />
            </View>
            <Text style={styles.imageCaption}>AFTER HOURS</Text>
          </View>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.heading}>What&apos;s Happening</Text>
        <Text style={styles.counter}>
          {String(activeIndex + 1).padStart(2, '0')}
          {' / '}
          {String(banners.length).padStart(2, '0')}
        </Text>
      </View>

      <FlatList
        ref={listRef}
        onLayout={({ nativeEvent }) => {
          setViewportWidth(nativeEvent.layout.width);
        }}
        data={banners}
        keyExtractor={(item) => item.id}
        renderItem={renderBanner}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, index) => ({
          length: cardWidth,
          offset: cardWidth * index,
          index,
        })}
        onScrollBeginDrag={() => setIsInteracting(true)}
        onMomentumScrollEnd={onScrollEnd}
        onScrollEndDrag={(event) => {
          if (!event.nativeEvent.velocity?.x) onScrollEnd(event);
        }}
        accessibilityLabel="After Hours promotional campaigns"
      />

      <View style={styles.pagination}>
        {banners.map((banner, index) => (
          <Pressable
            key={banner.id}
            onPress={() => goToSlide(index)}
            accessibilityRole="button"
            accessibilityLabel={`Show campaign ${index + 1}`}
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
    marginTop: 26,
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  banner: {
    height: 185,
    borderRadius: 18,
    marginHorizontal: 18,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  textContent: {
    flex: 1,
    paddingLeft: 19,
    paddingTop: 20,
    paddingBottom: 18,
    justifyContent: 'center',
    zIndex: 1,
  },
  category: {
    color: '#FFE0E7',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 27,
    marginTop: 10,
  },
  description: {
    color: '#F0D5DB',
    fontSize: 11,
    marginTop: 7,
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 13,
    alignSelf: 'flex-start',
    paddingVertical: 5,
  },
  exploreText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  bannerImage: {
    width: '39%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#00000024',
  },
  bannerPhoto: {
    width: '39%',
    height: '100%',
  },
  imageMark: {
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF66',
    borderRadius: 31,
  },
  imageCaption: {
    color: '#FFFFFFAA',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 15,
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
