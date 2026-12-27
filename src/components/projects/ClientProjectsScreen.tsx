import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';
import { theme } from '../../constants/theme';
import { useClientProjects } from '../../hooks/use-client-projects';
import { getProjectStage, getProjectStatusLabel, PROJECT_STAGES } from '../../lib/client-projects';
import ProjectCard from './ProjectCard';

export default function ClientProjectsScreen({ projectId }: { projectId?: string }) {
  const { projects, loading, signedIn, error, refresh } = useClientProjects(projectId);
  const project = projects[0];
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/account');
  };
  const action = (label: string, onPress: () => void) => <Pressable accessibilityRole="button" style={styles.button} onPress={onPress}><Text style={styles.buttonText}>{label}</Text></Pressable>;
  const header = <View style={styles.header}>
    {action('Back', back)}
    <Text style={styles.eyebrow}>AFTER HOURS / CLIENT WORKSPACE</Text>
    <Text style={styles.heading}>{projectId ? 'Project overview' : 'My Projects'}</Text>
    <Text style={styles.muted}>Your creative journey, all in one place.</Text>
  </View>;
  let content;
  if (loading) content = <View style={styles.panel}><ActivityIndicator color={theme.colors.primary} accessibilityLabel="Loading projects" /></View>;
  else if (error) content = <View style={styles.panel}><Text style={styles.text} accessibilityRole="alert">{error}</Text>{action('Try again', refresh)}</View>;
  else if (!signedIn) content = <View style={styles.panel}><Text style={styles.title}>Your private workspace</Text><Text style={styles.muted}>Sign in to view the projects assigned to your account.</Text>{action('Sign in', () => router.replace('/(tabs)/account'))}</View>;
  else if (projectId && project) content = <View style={styles.panel}>
    <Text style={styles.heading}>{project.title}</Text>
    <Text style={styles.status}>{getProjectStatusLabel(project.status)}</Text>
    <Text style={styles.title}>Project brief</Text><Text style={styles.text}>{project.description || 'Your team will add the project brief here.'}</Text>
    <Text style={styles.title}>Project stage</Text>
    <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 4, now: getProjectStage(project.status) }}><View style={[styles.fill, { width: `${getProjectStage(project.status) * 25}%` }]} /></View>
    <Text style={styles.muted}>Stage {getProjectStage(project.status)} of {PROJECT_STAGES.length}</Text>
    {PROJECT_STAGES.map((stage, index) => <Text key={stage.key} style={stage.key === project.status ? styles.status : styles.muted}>{index + 1}. {stage.label}{stage.key === project.status ? ' · Current stage' : ''}</Text>)}
    {action('Refresh project', refresh)}
  </View>;
  else if (projectId) content = <View style={styles.panel}><Text style={styles.title}>Project unavailable</Text><Text style={styles.muted}>This project may no longer exist or may not be assigned to your account.</Text>{action('View my projects', () => router.replace('/client-project' as Href))}</View>;
  else if (!projects.length) content = <View style={styles.panel}><Text style={styles.title}>Great work starts here.</Text><Text style={styles.muted}>Projects assigned to you by After Hours will appear here.</Text>{action('Start a project enquiry', () => router.push('/(tabs)/book'))}</View>;

  return <SafeAreaView style={styles.screen}>
    {!projectId && signedIn && !error && !loading && projects.length ? <FlatList data={projects} keyExtractor={item => item.id} renderItem={({ item, index }) => <ProjectCard project={item} index={index} onPress={() => router.push({ pathname: '/client-project/[id]', params: { id: item.id } })} />} ListHeaderComponent={header} contentContainerStyle={styles.content} refreshing={loading} onRefresh={refresh} /> : <ScrollView contentContainerStyle={styles.content}>{header}{content}</ScrollView>}
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { padding: 20, paddingBottom: 40 },
  header: { gap: 14, marginBottom: 24 },
  eyebrow: { color: theme.colors.primary, fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  heading: { color: theme.colors.white, fontSize: 32, fontWeight: '800' },
  title: { color: theme.colors.white, fontSize: 20, fontWeight: '700' },
  muted: { color: theme.colors.secondary, fontSize: 14, lineHeight: 23 },
  text: { color: theme.colors.white, fontSize: 15, lineHeight: 25 },
  status: { color: theme.colors.primary, fontSize: 15, fontWeight: '700' },
  panel: { padding: 20, backgroundColor: theme.colors.surface, borderRadius: 18, gap: 20 },
  button: { minHeight: 48, paddingHorizontal: 16, borderRadius: 10, backgroundColor: theme.colors.elevated, justifyContent: 'center', alignSelf: 'flex-start' },
  buttonText: { color: theme.colors.white, fontWeight: '700' },
  track: { height: 6, backgroundColor: theme.colors.border, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: theme.colors.primary },
});
