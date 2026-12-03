import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet } from 'react-native';
import { OrcamentosScreen } from './src/features/financeiro/orcamentos/OrcamentosScreen';

export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <OrcamentosScreen />
      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
});
