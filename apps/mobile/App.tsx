import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import { OrcamentosScreen } from './src/features/financeiro/orcamentos/OrcamentosScreen';

export default function App() {
  return (
    <View style={styles.container}>
      <OrcamentosScreen />
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
});
