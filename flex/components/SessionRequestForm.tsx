/** Form for creating a session request and responding to invitations. */
import { useRef, useState } from "react";
import { Button, Modal, StyleSheet, Text, TextInput, View } from "react-native";
import type { TrainingSession } from "@/utils/session-model";
import { SESSION_USERS, otherSessionRole } from "@/utils/session-demo-users";
import { acceptSessionRequest, createSessionRequest, declineSessionRequest } from "@/utils/session-service";
import { createSessionId } from "@/utils/session-seed";
import { withSessionTimeout } from "@/utils/session-operation-timeout";

/** Format a Date for a datetime-local field without changing its local wall time. */
function localDateTimeInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Show an invitee response control or a simple local session request form. */
export default function SessionRequestForm({
  userId,
  session,
  onClose,
  onSaved,
}: {
  userId: string;
  session?: TrainingSession;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [participantId, setParticipantId] = useState("");
  const [start, setStart] = useState(() => localDateTimeInput(new Date(Date.now() + 86400000)));
  const [duration, setDuration] = useState("60");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const requestId = useRef<string | null>(null);
  const eligible = SESSION_USERS.filter((person) => person.id !== userId && person.role === otherSessionRole(SESSION_USERS.find((item) => item.id === userId)?.role ?? "trainee"));
  const save = async (action: "accept" | "decline" | "create") => {
    setBusy(true); setMessage("");
    try {
      if (action === "accept" && session) await acceptSessionRequest(session.id, userId);
      else if (action === "decline" && session) await declineSessionRequest(session.id, userId);
      else {
        if (!participantId) throw new Error("Choose a participant.");
        const startAt = new Date(start);
        if (!Number.isFinite(startAt.getTime())) throw new Error("Choose a valid start time.");
        if (!requestId.current) requestId.current = createSessionId();
        await withSessionTimeout(
          createSessionRequest(userId, participantId, startAt.toISOString(), Number(duration), requestId.current),
          "session creation"
        );
        requestId.current = null;
      }
      onSaved();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The session operation failed.");
    } finally { setBusy(false); }
  };
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <Text style={styles.heading}>{session ? "Session request" : "Request a session"}</Text>
        {session ? <>
          <Text>Requested for {new Date(session.startAtUtc).toLocaleString()} · {session.durationMinutes} min</Text>
          {session.requestedById !== userId && session.status === "pending" ? <>
            <Button title="Accept request" disabled={busy} onPress={() => save("accept")} />
            <Button title="Decline request" disabled={busy} onPress={() => save("decline")} />
          </> : <Text>This request is waiting for the other participant.</Text>}
        </> : <>
          <Text>Participant</Text>
          {eligible.map((person) => <Button key={person.id} title={`${participantId === person.id ? "✓ " : ""}${person.displayName} (${person.role})`} onPress={() => setParticipantId(person.id)} />)}
          <Text>Start time (device local time)</Text>
          <TextInput accessibilityLabel="Start date and time" style={styles.input} value={start} onChangeText={setStart} placeholder="YYYY-MM-DDTHH:mm" />
          <Text>Duration in minutes</Text>
          <TextInput accessibilityLabel="Duration in minutes" style={styles.input} value={duration} onChangeText={setDuration} keyboardType="number-pad" />
          <Button title="Send request" disabled={busy} onPress={() => save("create")} />
        </>}
        {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}
        <Button title="Close" onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, padding: 24, paddingTop: 70, gap: 14 }, heading: { fontSize: 22, fontWeight: "700" }, input: { borderWidth: 1, borderColor: "#888", borderRadius: 8, padding: 10 }, error: { color: "#a00" } });
