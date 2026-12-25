/** Session detail view for invitations, cancellation approvals, notes, and media. */
import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import type { SessionDeletionRequest, TrainingSession } from "@/utils/session-model";
import { findSessionUser } from "@/utils/session-demo-users";
import { getPendingDeletionRequest, requestSessionDeletion, respondToSessionDeletion } from "@/utils/session-deletion-service";
import { hideCancelledSession } from "@/utils/session-service";
import SessionRequestForm from "@/components/SessionRequestForm";
import SessionNotes from "@/components/SessionNotes";
import SessionMedia from "@/components/SessionMedia";

/** Show participant actions while enforcing the status and ownership rules in services. */
export default function SessionDetails({ session, userId, onClose, onChanged }: {
  session: TrainingSession;
  userId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [deletion, setDeletion] = useState<SessionDeletionRequest>();
  const [requestResponseOpen, setRequestResponseOpen] = useState(false);
  const otherId = session.trainerId === userId ? session.traineeId : session.trainerId;
  const other = findSessionUser(otherId);
  const refresh = useCallback(async () => setDeletion(await getPendingDeletionRequest(session.id, userId)), [session.id, userId]);
  useEffect(() => { void refresh(); }, [refresh]);
  const askCancel = () => Alert.alert("Request cancellation?", "The session stays booked until both participants approve.", [
    { text: "Keep session", style: "cancel" },
    { text: "Request cancellation", onPress: async () => { try { await requestSessionDeletion(session.id, userId); await refresh(); onChanged(); } catch (e) { Alert.alert("Could not request cancellation", e instanceof Error ? e.message : "Try again."); } } },
  ]);
  const respond = async (decision: "approved" | "declined") => { if (!deletion) return; try { await respondToSessionDeletion(deletion.id, userId, decision); await refresh(); onChanged(); } catch (e) { Alert.alert("Could not respond", e instanceof Error ? e.message : "Try again."); } };
  const hide = async () => { await hideCancelledSession(session.id, userId); onChanged(); onClose(); };
  return <Modal visible animationType="slide" onRequestClose={onClose}>
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Session details</Text>
      <Text>With {other?.displayName ?? "Flex participant"}</Text>
      <Text>{new Date(session.startAtUtc).toLocaleString()}</Text>
      <Text>Duration: {session.durationMinutes} minutes · Ends {new Date(session.endAtUtc).toLocaleTimeString()}</Text>
      <Text style={styles.status}>Status: {session.status}</Text>
      {session.status === "pending" && <Button title="Review request" onPress={() => setRequestResponseOpen(true)} />}
      {session.status === "booked" && <>
        {deletion ? <View style={styles.card}>
          <Text>Cancellation requested. Your decision: {deletion.approvals[userId]}.</Text>
          {deletion.requestedById !== userId && deletion.approvals[userId] === "pending" && <View style={styles.row}>
            <Button title="Approve cancellation" onPress={() => void respond("approved")} />
            <Button title="Keep session" onPress={() => void respond("declined")} />
          </View>}
        </View> : <Button title="Request cancellation" onPress={askCancel} />}
        <SessionNotes sessionId={session.id} userId={userId} />
        <SessionMedia sessionId={session.id} userId={userId} />
      </>}
      {session.status === "cancelled" && <>
        <Text>This session was cancelled. It remains on your calendar until you remove it.</Text>
        <Button title="Remove from my calendar" onPress={() => void hide()} />
        <SessionNotes sessionId={session.id} userId={userId} />
        <SessionMedia sessionId={session.id} userId={userId} />
      </>}
      <Button title="Close details" onPress={onClose} />
    </ScrollView>
    {requestResponseOpen && <SessionRequestForm session={session} userId={userId} onClose={() => setRequestResponseOpen(false)} onSaved={() => { setRequestResponseOpen(false); onChanged(); }} />}
  </Modal>;
}

const styles = StyleSheet.create({ container: { padding: 18, paddingTop: 55, gap: 12 }, heading: { fontSize: 23, fontWeight: "700" }, status: { textTransform: "capitalize", fontWeight: "600" }, card: { padding: 12, borderWidth: StyleSheet.hairlineWidth, borderRadius: 8, gap: 8 }, row: { flexDirection: "row", justifyContent: "space-around" } });
