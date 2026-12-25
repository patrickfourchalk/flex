/** Participant calendar list with local-time formatting and explicit session states. */
import { useMemo, useState } from "react";
import { Button, FlatList, StyleSheet, Text, View } from "react-native";
import type { TrainingSession } from "@/utils/session-model";
import { findSessionUser, SESSION_USERS } from "@/utils/session-demo-users";

/** Render participant-visible requests and events in their device-local time zone. */
export default function SessionCalendar({
  sessions,
  userId,
  onSelect,
  onCreate,
}: {
  sessions: TrainingSession[];
  userId: string;
  onSelect: (session: TrainingSession) => void;
  onCreate: () => void;
}) {
  const sorted = useMemo(
    () => sessions.filter((item) => item.status !== "declined").slice().sort((a, b) => a.startAtUtc.localeCompare(b.startAtUtc)),
    [sessions]
  );
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const monthEvents = sorted.filter((item) => {
    const date = new Date(item.startAtUtc);
    return date.getFullYear() === visibleMonth.getFullYear() && date.getMonth() === visibleMonth.getMonth();
  });
  const cells = useMemo(() => {
    const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
    const offset = firstDay.getDay();
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), index - offset + 1);
      const events = monthEvents.filter((event) => {
        const start = new Date(event.startAtUtc);
        return start.getFullYear() === date.getFullYear() && start.getMonth() === date.getMonth() && start.getDate() === date.getDate();
      });
      return { date, events };
    });
  }, [monthEvents, visibleMonth]);
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Training calendar</Text>
      <Text style={styles.subheading}>Times use this device’s current time zone.</Text>
      <Text style={styles.subheading}>Available demo accounts</Text>
      {SESSION_USERS.map((person) => <Text key={person.id} style={styles.account}>
        {person.displayName} · {person.role}{person.isMock ? " · mock" : ""} · {person.email}
      </Text>)}
      <Button title="Request a session" onPress={onCreate} />
      <View style={styles.monthNav}>
        <Button title="‹" accessibilityLabel="Previous month" onPress={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))} />
        <Text style={styles.monthTitle}>{visibleMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</Text>
        <Button title="›" accessibilityLabel="Next month" onPress={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))} />
      </View>
      <View style={styles.grid}>
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <Text key={day} style={styles.weekday}>{day}</Text>)}
        {cells.map(({ date, events }) => <View key={date.toISOString()} style={[styles.day, date.getMonth() !== visibleMonth.getMonth() && styles.outsideDay]}>
          <Text>{date.getDate()}</Text>
          {events.length > 0 && <Text style={[styles.dayEvent, { color: stateColor(events[0].status) }]}>{events.length} ●</Text>}
        </View>)}
      </View>
      <Text style={styles.subheading}>Sessions this month</Text>
      <FlatList
        data={monthEvents}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={styles.empty}>No sessions yet.</Text>}
        renderItem={({ item }) => {
          const otherId = item.trainerId === userId ? item.traineeId : item.trainerId;
          const other = findSessionUser(otherId);
          return (
            <View style={styles.card}>
              <Text style={styles.heading}>{other?.displayName ?? "Flex participant"}</Text>
              <Text>{new Date(item.startAtUtc).toLocaleString()}</Text>
              <Text>{item.durationMinutes} min · <Text style={{ color: stateColor(item.status), fontWeight: "700" }}>{item.status}</Text></Text>
              <Button title="View details" onPress={() => onSelect(item)} />
            </View>
          );
        }}
      />
    </View>
  );
}

/** Use stable colors to distinguish pending, booked, and cancelled event states. */
function stateColor(status: TrainingSession["status"]): string {
  if (status === "pending") return "#a15c00";
  if (status === "cancelled") return "#8a3652";
  return "#176b3a";
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  card: { padding: 14, marginVertical: 6, borderWidth: StyleSheet.hairlineWidth, borderRadius: 10, gap: 5 },
  heading: { fontSize: 18, fontWeight: "600" },
  subheading: { color: "#666" },
  account: { fontSize: 12, color: "#555" },
  monthNav: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  monthTitle: { fontSize: 18, fontWeight: "600" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  weekday: { width: `${100 / 7}%`, textAlign: "center", fontWeight: "600", paddingVertical: 5 },
  day: { width: `${100 / 7}%`, height: 48, borderWidth: StyleSheet.hairlineWidth, borderColor: "#bbb", padding: 2 },
  outsideDay: { opacity: 0.35 },
  dayEvent: { fontSize: 10 },
  empty: { padding: 20, textAlign: "center" },
});
