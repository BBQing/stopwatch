import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, Vibration, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { useAudioPlayer } from 'expo-audio';
import { Btn, colors } from './ui';
import { Schedule, flatten, formatDuration } from './lib';

const msOf = (s: { seconds?: number }) => (s.seconds ?? 0) * 1000;

export function RunScreen({ schedule, onClose }: { schedule: Schedule; onClose: () => void }) {
  useKeepAwake();
  const steps = useMemo(() => flatten(schedule), [schedule]);
  const beep = useAudioPlayer(require('../assets/sounds/beep.wav'));
  const done = useAudioPlayer(require('../assets/sounds/done.wav'));

  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(msOf(steps[0]));
  const [running, setRunning] = useState(false); // starts paused
  const [finished, setFinished] = useState(false);
  const [epoch, setEpoch] = useState(0); // bump to restart the interval for the same step
  const remainingRef = useRef(remaining);

  const cur = steps[index];
  const isReps = !finished && cur.seconds === undefined;

  const alert = useCallback((long: boolean) => {
    Vibration.vibrate(long ? 600 : 200);
    const p = long ? done : beep;
    p.seekTo(0);
    p.play();
  }, [beep, done]);

  const goTo = useCallback((i: number, silent = false) => {
    if (i >= steps.length) {
      setFinished(true); setRunning(false); setRemaining(0); remainingRef.current = 0;
      if (!silent) alert(true);
      return;
    }
    const ms = msOf(steps[i]);
    remainingRef.current = ms;
    setIndex(i); setRemaining(ms); setEpoch((e) => e + 1);
    if (!silent) alert(false);
  }, [steps, alert]);

  useEffect(() => {
    if (!running || isReps || finished) return;
    const endAt = Date.now() + remainingRef.current;
    const id = setInterval(() => {
      const left = endAt - Date.now();
      if (left <= 0) {
        clearInterval(id);
        goTo(index + 1);
      } else {
        remainingRef.current = left;
        setRemaining(left);
      }
    }, 100);
    return () => clearInterval(id);
  }, [running, index, epoch, goTo, isReps, finished]);

  const label = (i: number) => steps[i].label || `Task ${i + 1}`;
  const describe = (i: number) =>
    steps[i].seconds !== undefined ? formatDuration(steps[i].seconds!) : `${steps[i].reps} reps`;
  const untouched = remaining === msOf(cur);

  return (
    <View style={styles.wrap}>
      <Text style={styles.name}>{schedule.name}</Text>
      <Text style={styles.meta}>
        {finished
          ? 'Done'
          : [
              cur.kind === 'pause' ? 'Rest' : 'Task',
              cur.sets > 1 ? `Set ${cur.set}/${cur.sets}` : null,
              cur.rounds > 1 ? `Round ${cur.round}/${cur.rounds}` : null,
              cur.blocks > 1 ? `Block ${cur.block}/${cur.blocks}` : null,
            ].filter(Boolean).join(' · ')}
      </Text>
      <View style={styles.center}>
        <Text style={styles.label}>{finished ? 'Finished!' : label(index)}</Text>
        {isReps ? (
          <>
            <Text style={styles.time}>{cur.reps}</Text>
            <Text style={styles.label}>reps</Text>
          </>
        ) : (
          <Text style={styles.time}>{formatDuration(Math.ceil(remaining / 1000))}</Text>
        )}
        {!finished && index + 1 < steps.length && (
          <Text style={styles.meta}>Next: {label(index + 1)} ({describe(index + 1)})</Text>
        )}
      </View>
      <View style={styles.row}>
        {!finished && (
          <Btn title="Back" kind="outline" onPress={() => goTo(Math.max(0, index - 1), true)} />
        )}
        {isReps ? (
          // Finishing a rep step means the user is active, so timed steps after it run automatically.
          <>
            <Btn title="Done" onPress={() => { setRunning(true); goTo(index + 1); }} />
            <Btn title="Skip" kind="outline" onPress={() => goTo(index + 1)} />
          </>
        ) : (
          !finished && (
            <>
              <Btn title={running ? 'Pause' : untouched ? 'Start' : 'Resume'} onPress={() => setRunning((r) => !r)} />
              <Btn title="Skip" kind="outline" onPress={() => goTo(index + 1)} />
            </>
          )
        )}
        <Btn title={finished ? 'Close' : 'Stop'} kind="outline" onPress={onClose} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, alignItems: 'center' },
  name: { fontSize: 17, fontWeight: '600', color: colors.text },
  meta: { color: colors.muted, marginTop: 4 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  label: { fontSize: 32, fontWeight: '500', color: colors.text, textAlign: 'center' },
  time: { fontSize: 96, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: 10, marginBottom: 16 },
});
