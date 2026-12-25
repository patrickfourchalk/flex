/** Participant note editor with owner-only update and removal controls. */
import { useCallback, useEffect, useState } from "react";
import { Alert, Button, StyleSheet, Text, TextInput, View } from "react-native";
import type { SessionNote } from "@/utils/session-model";
import { createSessionNote, listSessionNotes, removeSessionNote, updateSessionNote } from "@/utils/session-notes";
import { findSessionUser } from "@/utils/session-demo-users";

/** Load notes for a participant and permit edits only to their own notes. */
export default function SessionNotes({ sessionId, userId }: { sessionId: string; userId: string }) {
  const [notes, setNotes] = useState<SessionNote[]>([]);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => { try { setNotes(await listSessionNotes(sessionId, userId)); setError(""); } catch (e) { setNotes([]); setError(e instanceof Error ? e.message : "Notes could not be loaded."); } }, [sessionId, userId]);
  useEffect(() => { void refresh(); }, [refresh]);
  const save = async () => {
    try {
      if (editing) await updateSessionNote(editing, userId, text);
      else await createSessionNote(sessionId, userId, text);
      setText(""); setEditing(null); setError(""); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Note could not be saved."); }
  };
  const remove = (note: SessionNote) => Alert.alert("Delete note?", "This removes the note for all session participants.", [
    { text: "Keep", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: async () => { try { await removeSessionNote(note.id, userId); await refresh(); } catch (e) { setError(e instanceof Error ? e.message : "Note could not be removed."); } } },
  ]);
  return <View style={styles.container}>
    <Text style={styles.heading}>Session notes</Text>
    {notes.map((note) => <View key={note.id} style={styles.card}>
      <Text style={styles.author}>{findSessionUser(note.authorId)?.displayName ?? "Participant"}</Text>
      <Text>{note.text}</Text>
      {note.authorId === userId && <View style={styles.row}>
        <Button title="Edit" onPress={() => { setEditing(note.id); setText(note.text); }} />
        <Button title="Delete" onPress={() => remove(note)} />
      </View>}
    </View>)}
    <TextInput accessibilityLabel="Session note" multiline maxLength={500} value={text} onChangeText={setText} placeholder="Add feedback or a note (up to 500 characters)" style={styles.input} />
    <Button title={editing ? "Save changes" : "Add note"} onPress={save} disabled={!text.trim()} />
    {!!editing && <Button title="Stop editing" onPress={() => { setEditing(null); setText(""); }} />}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </View>;
}

const styles = StyleSheet.create({ container: { gap: 8, marginTop: 18 }, heading: { fontSize: 18, fontWeight: "700" }, card: { padding: 10, borderWidth: StyleSheet.hairlineWidth, borderRadius: 8, gap: 5 }, author: { fontWeight: "600" }, row: { flexDirection: "row" }, input: { minHeight: 70, borderWidth: 1, borderColor: "#888", borderRadius: 8, padding: 10, textAlignVertical: "top" }, error: { color: "#a00" } });
