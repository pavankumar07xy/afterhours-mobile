import type { ImageSourcePropType } from 'react-native';

export type ServiceCategory =
  | 'Branding'
  | 'Content'
  | 'Marketing'
  | 'Websites';

export type Service = {
  id: string;
  number: string;
  category: ServiceCategory;
  title: string;
  tagline: string;
  description: string;
  image: ImageSourcePropType;
  deliverables: string[];
};

export const services: Service[] = [
  {
    id: 'branding',
    number: '01',
    category: 'Branding',
    title: 'Branding & Identity',
    tagline: 'Make your brand unforgettable.',
    description:
      'We create distinctive brand identities that tell your story and make a lasting impression.',
    image: require('../../assets/images/service-branding.jpg'),
    deliverables: [
      'Brand strategy & positioning',
      'Logo and visual identity',
      'Typography & color systems',
      'Menus, packaging & brand assets',
      'Brand guidelines',
    ],
  },
  {
    id: 'content',
    number: '02',
    category: 'Content',
    title: 'Food Content',
    tagline: 'Content worth craving.',
    description:
      'Photography, short-form videos and creative storytelling that bring your food and brand to life.',
    image: require('../../assets/images/service-content.jpg'),
    deliverables: [
      'Food photography',
      'Instagram Reels',
      'Short-form video production',
      'Creative campaign concepts',
      'Social media content',
    ],
  },
  {
    id: 'marketing',
    number: '03',
    category: 'Marketing',
    title: 'Digital Marketing',
    tagline: 'Turn views into visitors.',
    description:
      'Creative digital campaigns designed to help your business reach and engage the right audience.',
    image: require('../../assets/images/service-marketing.jpg'),
    deliverables: [
      'Social media strategy',
      'Instagram & Facebook campaigns',
      'Paid advertising',
      'Campaign creative',
      'Performance reporting',
    ],
  },
  {
    id: 'websites',
    number: '04',
    category: 'Websites',
    title: 'Websites & Digital',
    tagline: 'Your brand. Everywhere.',
    description:
      'Modern digital experiences that communicate your brand and make it easier for customers to connect.',
    image: require('../../assets/images/service-websites.jpg'),
    deliverables: [
      'Website design',
      'Responsive development',
      'Restaurant menus & landing pages',
      'Digital brand experiences',
      'Website maintenance',
    ],
  },
];

export const serviceCategories = [
  'All',
  'Branding',
  'Content',
  'Marketing',
  'Websites',
] as const;

export type ServiceFilter = (typeof serviceCategories)[number];
