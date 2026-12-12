import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Schedule, loadSchedules, saveSchedules } from './src/lib';
import { ListScreen } from './src/ListScreen';
import { EditScreen } from './src/EditScreen';
import { RunScreen } from './src/RunScreen';
import { colors } from './src/ui';

type Screen =
  | { kind: 'list' }
  | { kind: 'edit'; schedule: Schedule | null }
  | { kind: 'run'; schedule: Schedule };

export default function App() {
  const [schedules, setSchedules] = useState<Schedule[] | null>(null);
  const [screen, setScreen] = useState<Screen>({ kind: 'list' });

  useEffect(() => { loadSchedules().then(setSchedules); }, []);

  // Android back button returns to the list instead of closing the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen.kind === 'list') return false;
      setScreen({ kind: 'list' });
      return true;
    });
    return () => sub.remove();
  }, [screen.kind]);

  if (!schedules) return null;

  const update = (next: Schedule[]) => { setSchedules(next); saveSchedules(next); };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root}>
        <StatusBar style="dark" />
        {screen.kind === 'list' && (
          <ListScreen
            schedules={schedules}
            onNew={() => setScreen({ kind: 'edit', schedule: null })}
            onEdit={(s) => setScreen({ kind: 'edit', schedule: s })}
            onRun={(s) => setScreen({ kind: 'run', schedule: s })}
            onDelete={(s) => update(schedules.filter((x) => x.id !== s.id))}
          />
        )}
        {screen.kind === 'edit' && (
          <EditScreen
            initial={screen.schedule}
            onCancel={() => setScreen({ kind: 'list' })}
            onSave={(s) => {
              update(schedules.some((x) => x.id === s.id) ? schedules.map((x) => (x.id === s.id ? s : x)) : [...schedules, s]);
              setScreen({ kind: 'list' });
            }}
          />
        )}
        {screen.kind === 'run' && <RunScreen schedule={screen.schedule} onClose={() => setScreen({ kind: 'list' })} />}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.bg } });
