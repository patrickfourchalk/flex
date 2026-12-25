/** App-owned local session calendar and participant scheduling entry point. */
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, AppState, Button, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/app/utils/authContext";
import LoginForm from "@/components/LoginForm";
import SessionCalendar from "@/components/SessionCalendar";
import SessionDetails from "@/components/SessionDetails";
import SessionRequestForm from "@/components/SessionRequestForm";
import type { TrainingSession } from "@/utils/session-model";
import { ensureSessionSeeds } from "@/utils/session-seed";
import { listSessionsForUser } from "@/utils/session-service";
import { withSessionTimeout } from "@/utils/session-operation-timeout";

/** Load participant-visible events and reconcile timed out request retries by refresh. */
export default function CalendarScreen() {
  const { user, isLoading } = useAuth();
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [selected, setSelected] = useState<TrainingSession>();
  const [requestOpen, setRequestOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError("");
    try {
      const next = await withSessionTimeout((async () => {
        await ensureSessionSeeds();
        return listSessionsForUser(user.id);
      })(), "calendar display");
      setSessions(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Calendar could not be loaded.");
    } finally { setLoading(false); }
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    // Reformat UTC event instants after the app resumes in a changed device time zone.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => subscription.remove();
  }, [refresh]);
  const requestSaved = () => {
    setRequestOpen(false);
    void refresh();
  };
  if (isLoading) return <View style={styles.center}><ActivityIndicator /></View>;
  if (!user) return <LoginForm />;
  return <View style={styles.screen}>
    {loading && <View style={styles.loading}><ActivityIndicator /><Text>Loading calendar…</Text></View>}
    {!!error && <View style={styles.errorBox}><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Button title="Retry calendar" onPress={() => void refresh()} /></View>}
    {!loading && <SessionCalendar sessions={sessions} userId={user.id} onSelect={setSelected} onCreate={() => setRequestOpen(true)} />}
    {selected && <SessionDetails session={selected} userId={user.id} onClose={() => setSelected(undefined)} onChanged={() => { setSelected(undefined); void refresh(); }} />}
    {requestOpen && <SessionRequestForm userId={user.id} onClose={() => setRequestOpen(false)} onSaved={requestSaved} />}
  </View>;
}

const styles = StyleSheet.create({ screen: { flex: 1 }, center: { flex: 1, justifyContent: "center" }, loading: { alignItems: "center", padding: 12, gap: 6 }, errorBox: { padding: 12 }, error: { color: "#a00" } });
