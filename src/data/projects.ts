import type { ImageSourcePropType } from 'react-native';

export const projectCategories = [
  'All',
  'Websites',
] as const;

export type ProjectFilter = (typeof projectCategories)[number];

export type ProjectCategory = Exclude<ProjectFilter, 'All'>;

export type Project = {
  id: string;
  number: string;
  title: string;
  category: ProjectCategory;
  sector: string;
  summary: string;
  overview: string;
  image: ImageSourcePropType;
  highlights: string[];
  website?: string;
};

export const projects: Project[] = [
  {
    id: 'blackboard',
    number: '01',
    title: 'Blackboard Restaurant',
    category: 'Websites',
    sector: 'Hospitality',
    summary: 'Restaurant website experience',
    overview:
      'A digital presence for Blackboard Restaurant, ' +
      'presenting its hospitality identity, dining ' +
      'experience and services.',
    image: require('../../assets/images/project-blackboard.jpg'),
    highlights: [
      'Restaurant-focused digital experience',
      'Brand presentation',
      'Website content and navigation',
    ],
    website: 'https://blackboardrestaurant.com',
  },
];
