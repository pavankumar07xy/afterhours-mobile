import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import {
  serviceCategories,
  type ServiceFilter,
} from '../../data/services';
import { theme } from '../../constants/theme';

type Props = {
  selected: ServiceFilter;
  onSelect: (category: ServiceFilter) => void;
};

export default function ServiceFilters({ selected, onSelect }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
      accessibilityLabel="Filter services">
      {serviceCategories.map((category) => {
        const isSelected = selected === category;

        return (
          <Pressable
            key={category}
            style={[styles.filter, isSelected && styles.activeFilter]}
            onPress={() => onSelect(category)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`Filter by ${category}`}>
            <Text style={[styles.label, isSelected && styles.activeLabel]}>
              {category}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    gap: 9,
    paddingVertical: 6,
  },
  filter: {
    backgroundColor: '#202020',
    borderRadius: 25,
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: '#303030',
  },
  activeFilter: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  label: {
    color: '#BBBBBB',
    fontSize: 12,
    fontWeight: '700',
  },
  activeLabel: {
    color: '#FFFFFF',
  },
});
