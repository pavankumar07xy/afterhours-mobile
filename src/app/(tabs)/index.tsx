import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ExpertiseCards from '../../components/home/ExpertiseCards';
import FeaturedWork from '../../components/home/FeaturedWork';
import HomeHeader from '../../components/home/HomeHeader';
import PromoCarousel from '../../components/home/PromoCarousel';
import ProjectCTA from '../../components/home/ProjectCTA';
import QuickActions from '../../components/home/QuickActions';
import WelcomeSection from '../../components/home/WelcomeSection';
import WhyAfterHours from '../../components/home/WhyAfterHours';


export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top }]}>
        <HomeHeader />

        <WelcomeSection />

        <QuickActions />

        <PromoCarousel />

        <ExpertiseCards />

        <FeaturedWork />

        <WhyAfterHours />

        <ProjectCTA />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  scrollContent: {
    paddingBottom: 40,
  },
});
