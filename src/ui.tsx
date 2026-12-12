import { Pressable, Text, StyleSheet, ViewStyle } from 'react-native';

export const colors = { primary: '#3b5bdb', bg: '#f6f7fb', card: '#fff', text: '#1c1f2a', muted: '#6b7280', danger: '#d6336c' };

export function Btn({ title, onPress, kind = 'solid', disabled, style }: {
  title: string; onPress: () => void; kind?: 'solid' | 'outline' | 'text'; disabled?: boolean; style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.btn, kind === 'solid' && styles.solid, kind === 'outline' && styles.outline, disabled && { opacity: 0.4 }, style]}
    >
      <Text style={[styles.btnText, kind !== 'solid' && { color: colors.primary }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  solid: { backgroundColor: colors.primary },
  outline: { borderWidth: 1, borderColor: colors.primary },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
