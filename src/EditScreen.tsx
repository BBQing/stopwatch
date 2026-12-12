import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Btn, colors } from './ui';
import { Schedule, Step, formatDuration, newId, parseDuration, parseReps } from './lib';

type StepDraft = { key: string; label: string; mode: 'time' | 'reps'; value: string; sets: string; pause: string };
type BlockDraft = { key: string; repeat: string; pause: string; steps: StepDraft[] };

const newStep = (label = '', mode: 'time' | 'reps' = 'time', value = '0:30', sets = '1', pause = ''): StepDraft => ({
  key: newId(), label, mode, value, sets, pause,
});
// A pause is optional: empty means "none".
const pauseValid = (t: string) => t.trim() === '' || parseDuration(t) !== null;
const pauseOf = (t: string) => (t.trim() === '' ? undefined : parseDuration(t)!);
const fmtPause = (n?: number) => (n ? formatDuration(n) : '');

const stepValid = (s: StepDraft) =>
  (s.mode === 'time' ? parseDuration(s.value) : parseReps(s.value)) !== null &&
  parseReps(s.sets) !== null &&
  pauseValid(s.pause);

const toStep = (s: StepDraft): Step => ({
  label: s.label.trim(),
  ...(s.mode === 'time' ? { seconds: parseDuration(s.value)! } : { reps: parseReps(s.value)! }),
  sets: parseReps(s.sets)!,
  pause: pauseOf(s.pause),
});

const fromStep = (s: Step): StepDraft =>
  newStep(
    s.label,
    s.seconds !== undefined ? 'time' : 'reps',
    s.seconds !== undefined ? formatDuration(s.seconds) : String(s.reps ?? 1),
    String(s.sets ?? 1),
    fmtPause(s.pause),
  );

export function EditScreen({ initial, onCancel, onSave }: {
  initial: Schedule | null;
  onCancel: () => void;
  onSave: (s: Schedule) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [blocks, setBlocks] = useState<BlockDraft[]>(
    initial
      ? initial.blocks.map((b) => ({
          key: b.id,
          repeat: String(b.repeat),
          pause: fmtPause(b.pause),
          steps: b.steps.map(fromStep),
        }))
      : [{ key: newId(), repeat: '1', pause: '', steps: [newStep('Task', 'time', '0:30', '1', '0:30')] }],
  );

  const updateBlock = (bi: number, f: (b: BlockDraft) => BlockDraft) =>
    setBlocks((all) => all.map((b, i) => (i === bi ? f(b) : b)));
  const updateStep = (bi: number, si: number, patch: Partial<StepDraft>) =>
    updateBlock(bi, (b) => ({ ...b, steps: b.steps.map((s, j) => (j === si ? { ...s, ...patch } : s)) }));
  const swap = <T,>(a: T[], i: number, j: number) => {
    const c = [...a];
    [c[i], c[j]] = [c[j], c[i]];
    return c;
  };

  const canSave =
    name.trim() !== '' &&
    blocks.length > 0 &&
    blocks.every((b) => parseReps(b.repeat) !== null && pauseValid(b.pause) && b.steps.length > 0 && b.steps.every(stepValid));

  const save = () =>
    onSave({
      id: initial?.id ?? newId(),
      name: name.trim(),
      blocks: blocks.map((b) => ({
        id: b.key,
        repeat: parseReps(b.repeat)!,
        pause: pauseOf(b.pause),
        steps: b.steps.map(toStep),
      })),
    });

  const bad = (ok: boolean) => (ok ? null : { borderColor: colors.danger });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <View style={styles.header}>
        <Btn title="Cancel" kind="text" onPress={onCancel} />
        <Text style={styles.title}>{initial ? 'Edit schedule' : 'New schedule'}</Text>
        <Btn title="Save" kind="text" disabled={!canSave} onPress={save} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 12 }} keyboardShouldPersistTaps="handled">
        <TextInput style={styles.input} placeholder="Schedule name" value={name} onChangeText={setName} />
        <Text style={styles.hint}>
          Times as m:ss (0:30) or seconds. ⏱ / # switches a task between timed and reps (waits for Done).
          A block's pause replaces its last task's pause.
        </Text>

        {blocks.map((b, bi) => (
          <View key={b.key} style={styles.block}>
            <View style={styles.rowTight}>
              <Text style={styles.blockTitle}>Block {bi + 1}</Text>
              <View style={{ flex: 1 }} />
              <Btn title="↑" kind="text" disabled={bi === 0} style={styles.small}
                onPress={() => setBlocks((a) => swap(a, bi, bi - 1))} />
              <Btn title="↓" kind="text" disabled={bi === blocks.length - 1} style={styles.small}
                onPress={() => setBlocks((a) => swap(a, bi, bi + 1))} />
              <Btn title="🗑" kind="text" disabled={blocks.length === 1} style={styles.small}
                onPress={() => setBlocks((a) => a.filter((_, i) => i !== bi))} />
            </View>
            <View style={styles.rowTight}>
              <Text style={styles.hint}>repeat ×</Text>
              <TextInput
                style={[styles.input, styles.narrow, bad(parseReps(b.repeat) !== null)]}
                keyboardType="number-pad" value={b.repeat}
                onChangeText={(t) => updateBlock(bi, (x) => ({ ...x, repeat: t }))}
              />
              <Text style={styles.hint}>pause after block</Text>
              <TextInput
                style={[styles.input, styles.wide, bad(pauseValid(b.pause))]}
                keyboardType="numbers-and-punctuation" placeholder="none" value={b.pause}
                onChangeText={(t) => updateBlock(bi, (x) => ({ ...x, pause: t }))}
              />
            </View>

            {b.steps.map((s, si) => (
              <View key={s.key} style={styles.task}>
                <View style={styles.rowTight}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]} placeholder="Task label"
                    value={s.label} onChangeText={(t) => updateStep(bi, si, { label: t })}
                  />
                  <Btn title="↑" kind="text" disabled={si === 0} style={styles.small}
                    onPress={() => updateBlock(bi, (x) => ({ ...x, steps: swap(x.steps, si, si - 1) }))} />
                  <Btn title="↓" kind="text" disabled={si === b.steps.length - 1} style={styles.small}
                    onPress={() => updateBlock(bi, (x) => ({ ...x, steps: swap(x.steps, si, si + 1) }))} />
                  <Btn title="✕" kind="text" style={styles.small}
                    onPress={() => updateBlock(bi, (x) => ({ ...x, steps: x.steps.filter((_, j) => j !== si) }))} />
                </View>
                <View style={styles.rowTight}>
                  <Btn
                    title={s.mode === 'time' ? '⏱' : '#'} kind="outline" style={styles.mode}
                    onPress={() =>
                      updateStep(bi, si, s.mode === 'time' ? { mode: 'reps', value: '10' } : { mode: 'time', value: '0:30' })
                    }
                  />
                  <TextInput
                    style={[styles.input, styles.wide, bad(stepValid({ ...s, sets: '1', pause: '' }))]}
                    keyboardType="numbers-and-punctuation" value={s.value}
                    placeholder={s.mode === 'time' ? 'm:ss' : 'reps'}
                    onChangeText={(t) => updateStep(bi, si, { value: t })}
                  />
                  <Text style={styles.hint}>sets</Text>
                  <TextInput
                    style={[styles.input, styles.narrow, bad(parseReps(s.sets) !== null)]}
                    keyboardType="number-pad" value={s.sets}
                    onChangeText={(t) => updateStep(bi, si, { sets: t })}
                  />
                  <Text style={styles.hint}>pause</Text>
                  <TextInput
                    style={[styles.input, styles.wide, bad(pauseValid(s.pause))]}
                    keyboardType="numbers-and-punctuation" placeholder="none" value={s.pause}
                    onChangeText={(t) => updateStep(bi, si, { pause: t })}
                  />
                </View>
              </View>
            ))}
            <Btn title="+ Add task" kind="outline"
              onPress={() => updateBlock(bi, (x) => ({ ...x, steps: [...x.steps, newStep()] }))} />
          </View>
        ))}

        <Btn
          title="+ Add block" kind="outline"
          onPress={() => setBlocks((a) => [...a, { key: newId(), repeat: '1', pause: '', steps: [newStep()] }])}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 8 },
  title: { fontSize: 17, fontWeight: '600', color: colors.text },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: '#d9dce5', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, fontSize: 16 },
  narrow: { width: 52, textAlign: 'center' },
  wide: { width: 74, textAlign: 'center' },
  hint: { color: colors.muted, fontSize: 12 },
  block: { backgroundColor: '#eceffa', borderRadius: 14, padding: 10, gap: 8 },
  blockTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  task: { backgroundColor: colors.card, borderRadius: 10, padding: 8, gap: 6 },
  rowTight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mode: { paddingHorizontal: 0, width: 36 },
  small: { paddingHorizontal: 8, paddingVertical: 2 },
});
