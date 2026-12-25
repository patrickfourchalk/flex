/** Local media picker, participant approval queue, and approved media viewer. */
import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Image, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { VideoView, useVideoPlayer } from "expo-video";
import type { SessionMedia as SessionMediaRecord } from "@/utils/session-model";
import { addSessionMedia, approveSessionMedia, listApprovedSessionMedia, listPendingSessionMedia, removeSessionMedia, updateSessionMedia } from "@/utils/session-media";
import { findSessionUser } from "@/utils/session-demo-users";

/** Keep items pending until every session participant approves the current file version. */
export default function SessionMedia({ sessionId, userId }: { sessionId: string; userId: string }) {
  const [approved, setApproved] = useState<SessionMediaRecord[]>([]);
  const [pending, setPending] = useState<SessionMediaRecord[]>([]);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => { try { const [nextApproved, nextPending] = await Promise.all([listApprovedSessionMedia(sessionId, userId), listPendingSessionMedia(sessionId, userId)]); setApproved(nextApproved); setPending(nextPending); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Media could not be loaded."); } }, [sessionId, userId]);
  useEffect(() => { void refresh(); }, [refresh]);
  const choose = async (mediaTypes: ImagePicker.MediaType[], replaceId?: string) => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes, quality: 1, allowsMultipleSelection: false });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    try {
      const selected = { uri: asset.uri, mimeType: asset.mimeType, fileName: asset.fileName };
      if (replaceId) await updateSessionMedia(replaceId, userId, selected);
      else await addSessionMedia(sessionId, userId, selected);
      await refresh();
    } catch (e) {
      const explanation = e instanceof Error ? e.message : "No media was saved.";
      setError(explanation);
      Alert.alert("Media save failed", `${explanation}\nNo media data was saved.`);
    }
  };
  const approve = async (item: SessionMediaRecord) => { try { await approveSessionMedia(item.id, userId); await refresh(); } catch (e) { setError(e instanceof Error ? e.message : "Approval failed."); } };
  const remove = async (item: SessionMediaRecord) => { try { await removeSessionMedia(item.id, userId); await refresh(); } catch (e) { setError(e instanceof Error ? e.message : "Media could not be removed."); } };
  return <View style={styles.container}>
    <Text style={styles.heading}>Session media</Text>
    <View style={styles.row}><Button title="Add photo" onPress={() => void choose(["images"])} /><Button title="Add video" onPress={() => void choose(["videos"])} /></View>
    {!!pending.length && <Text style={styles.subheading}>Needs participant approval</Text>}
    {!!pending.length && <Text style={styles.caption}>Review each upload for offensive symbolism, violence, and nudity before approving.</Text>}
    {pending.map((item) => <View style={styles.card} key={item.id}>
      <Text>{findSessionUser(item.authorId)?.displayName ?? "Participant"} · {item.kind} · {(item.sizeBytes / 1048576).toFixed(1)} MB</Text>
      {item.kind === "image/jpeg" ? <Image source={{ uri: item.localUri }} resizeMode="contain" style={styles.image} /> : <ApprovedVideo uri={item.localUri} />}
      {item.authorId === userId ? <Text>Waiting for the other participant’s approval.</Text> : <Button title="Approve this upload" onPress={() => void approve(item)} />}
      {item.authorId === userId && <>
        <Button title="Replace upload (approval resets)" onPress={() => void choose(item.kind === "image/jpeg" ? ["images"] : ["videos"], item.id)} />
        <Button title="Remove upload" onPress={() => void remove(item)} />
      </>}
    </View>)}
    {approved.map((item) => <View style={styles.card} key={item.id}>
      <Text>{findSessionUser(item.authorId)?.displayName ?? "Participant"} · approved</Text>
      {item.kind === "image/jpeg" ? <Image source={{ uri: item.localUri }} resizeMode="contain" style={styles.image} /> : <ApprovedVideo uri={item.localUri} />}
      {item.authorId === userId && <>
        <Button title="Edit media (approval required again)" onPress={() => void choose(item.kind === "image/jpeg" ? ["images"] : ["videos"], item.id)} />
        <Button title="Remove media" onPress={() => void remove(item)} />
      </>}
    </View>)}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    <Text style={styles.caption}>Only JPEG photos and MP4 videos are supported. Each upload needs both participants’ approval.</Text>
  </View>;
}

/** Player component mounted only for an approved MP4 attachment. */
function ApprovedVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (instance) => { instance.loop = false; });
  return <VideoView player={player} style={styles.video} nativeControls contentFit="contain" />;
}

const styles = StyleSheet.create({ container: { gap: 8, marginTop: 20 }, heading: { fontSize: 18, fontWeight: "700" }, subheading: { fontWeight: "600", marginTop: 6 }, row: { flexDirection: "row", justifyContent: "space-around" }, card: { padding: 10, borderWidth: StyleSheet.hairlineWidth, borderRadius: 8, gap: 8 }, image: { width: "100%", height: 220 }, video: { width: "100%", height: 220 }, error: { color: "#a00" }, caption: { color: "#666", fontSize: 12 } });
