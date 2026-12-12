import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Btn, colors } from './ui';
import { Schedule, flatten, formatDuration, hasRepSteps, totalSeconds } from './lib';

export function ListScreen({ schedules, onNew, onEdit, onRun, onDelete }: {
  schedules: Schedule[];
  onNew: () => void;
  onEdit: (s: Schedule) => void;
  onRun: (s: Schedule) => void;
  onDelete: (s: Schedule) => void;
}) {
  const confirmDelete = (s: Schedule) =>
    Alert.alert(`Delete "${s.name}"?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(s) },
    ]);

  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.title}>Schedules</Text>
      <FlatList
        data={schedules}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
        ListEmptyComponent={<Text style={styles.empty}>No schedules yet.{'\n'}Tap “New schedule” to create one.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => onEdit(item)} onLongPress={() => confirmDelete(item)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>
                {flatten(item).filter((x) => x.kind === 'task').length} tasks · {formatDuration(totalSeconds(item))}{hasRepSteps(item) ? ' + reps' : ''}
              </Text>
            </View>
            <Btn title="🗑" kind="text" onPress={() => confirmDelete(item)} />
            <Btn title="Start" onPress={() => onRun(item)} />
          </Pressable>
        )}
      />
      <View style={{ padding: 16 }}>
        <Btn title="New schedule" onPress={onNew} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '700', color: colors.text, padding: 16, paddingBottom: 0 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 80 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 14, gap: 4, elevation: 1 },
  name: { fontSize: 17, fontWeight: '600', color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
});
