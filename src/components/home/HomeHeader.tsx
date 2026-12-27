import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { theme } from '../../constants/theme';
import { NOTIFICATIONS } from '../../lib/routes';

export default function HomeHeader() {
  const openAccount = () => {
    router.push('/(tabs)/account');
  };

  const openNotifications = () => {
    router.push(NOTIFICATIONS);
  };

  return (
    <View style={styles.container}>
      <View style={styles.brandContainer}>
        <Image
          accessibilityLabel="After Hours Creative and Digital Studio"
          resizeMode="contain"
          source={require('../../../assets/images/afterhours-logo-white.png')}
          style={styles.logo}
        />
      </View>

      <View style={styles.actions}>
        <Pressable
          style={styles.iconButton}
          onPress={openNotifications}
          accessibilityRole="button"
          accessibilityLabel="Open notifications">
          <Ionicons
            name="notifications-outline"
            size={23}
            color={theme.colors.white}
          />
        </Pressable>

        <Pressable
          style={styles.profileButton}
          onPress={openAccount}
          accessibilityRole="button"
          accessibilityLabel="Open account">
          <Ionicons
            name="person-outline"
            size={21}
            color={theme.colors.white}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
  },
  brandContainer: {
    flex: 1,
  },
  logo: {
    width: 150,
    height: 58,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconButton: {
    padding: 9,
  },
  profileButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
