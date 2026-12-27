import { getEntranceAnimation } from '../../lib/entrance-animation';
import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { theme } from '../../constants/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

type AppRoute = '/(tabs)/book' | '/(tabs)/services' | '/(tabs)/account';

type Action = {
  label: string;
  icon: IconName;
  route: AppRoute;
  primary?: boolean;
};

const actions: Action[] = [
  {
    label: 'Start Project',
    icon: 'add',
    route: '/(tabs)/book',
    primary: true,
  },
  {
    label: 'Book Call',
    icon: 'calendar-outline',
    route: '/(tabs)/book',
  },
  {
    label: 'Services',
    icon: 'layers-outline',
    route: '/(tabs)/services',
  },
  {
    label: 'Saved Ideas',
    icon: 'bookmark-outline',
    route: '/(tabs)/account',
  },
];

export default function QuickActions() {
  return (
    <Animated.View
      entering={getEntranceAnimation(FadeInUp.delay(150).duration(650))}
      style={styles.container}>
      {actions.map((action) => (
        <Pressable
          key={action.label}
          style={styles.action}
          onPress={() => router.push(action.route)}
          accessibilityRole="button"
          accessibilityLabel={action.label}>
          <View style={[styles.circle, action.primary && styles.primaryCircle]}>
            <Ionicons
              name={action.icon}
              size={24}
              color={theme.colors.white}
            />
          </View>

          <Text style={styles.label}>{action.label}</Text>
        </Pressable>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 18,
    paddingVertical: 20,
    paddingHorizontal: 10,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.large,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
  },
  action: {
    width: '25%',
    alignItems: 'center',
    gap: 10,
  },
  circle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.3,
    borderColor: theme.colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCircle: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  label: {
    color: theme.colors.white,
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
});
