package com.shurikensquad.game;

import android.text.TextUtils;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.LeaderboardsClient;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.PlayGamesSdk;
import com.google.android.gms.games.SnapshotsClient;
import com.google.android.gms.games.leaderboard.LeaderboardScore;
import com.google.android.gms.games.leaderboard.LeaderboardVariant;
import com.google.android.gms.games.snapshot.Snapshot;
import com.google.android.gms.games.snapshot.SnapshotMetadataChange;

import java.nio.charset.StandardCharsets;

/**
 * Google Play Games (v2): the stage leaderboard (sign-in, score submit, the first players and the player's own place, the
 * leaderboard screen; JS side features/ranking.js) and the cloud save (one Saved Games slot holding the save JSON; JS side features/gpsave.js).
 * Stays switched off until res/values/games-ids.xml holds the game's Play Games project id and leaderboard id
 * (Play Console > Play Games Services). Sign-in works only for copies whose signing certificate has a credential of its own
 * there: Google Play signs with its own keys, not with the upload key (store/PLAY_STORE.md, 7b).
 */
@CapacitorPlugin(name = "PlayGames")
public class PlayGamesPlugin extends Plugin {
    private boolean ready = false;

    // a small number from the page arrives as an Integer, and PluginCall.getLong() answers only for a Long: until December
    // 2026 every score was refused here as "bad_score"
    static long num(PluginCall call, String name, long or) {
        Object v = call.getData().opt(name);
        return v instanceof Number ? ((Number) v).longValue() : or;
    }

    private String res(String name) {
        int id = getContext().getResources().getIdentifier(name, "string", getContext().getPackageName());
        return id == 0 ? "" : getContext().getString(id).trim();
    }

    private boolean configured() {
        String app = res("game_services_project_id");
        return !TextUtils.isEmpty(app) && TextUtils.isDigitsOnly(app) && !TextUtils.isEmpty(res("leaderboard_best_stage"));
    }

    @Override
    public void load() {
        if (!configured()) return;
        try {
            PlayGamesSdk.initialize(getContext());
            ready = true;
        } catch (Exception e) {
            ready = false;
        }
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("configured", configured());
        r.put("ready", ready);
        if (!ready) { r.put("signedIn", false); call.resolve(r); return; }
        PlayGames.getGamesSignInClient(getActivity()).isAuthenticated().addOnCompleteListener(t -> {
            r.put("signedIn", t.isSuccessful() && t.getResult() != null && t.getResult().isAuthenticated());
            call.resolve(r);
        });
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        if (!ready) { call.reject("not_configured"); return; }
        PlayGames.getGamesSignInClient(getActivity()).signIn().addOnCompleteListener(t -> {
            JSObject r = new JSObject();
            r.put("signedIn", t.isSuccessful() && t.getResult() != null && t.getResult().isAuthenticated());
            call.resolve(r);
        });
    }

    @PluginMethod
    public void submitBestStage(PluginCall call) {
        if (!ready) { call.reject("not_configured"); return; }
        long score = num(call, "score", 0);
        if (score < 1) { call.reject("bad_score"); return; }
        // resolves once Google has taken it: a score that did not arrive is sent again by the JS side
        PlayGames.getLeaderboardsClient(getActivity()).submitScoreImmediate(res("leaderboard_best_stage"), score).addOnCompleteListener(t -> {
            if (t.isSuccessful()) call.resolve(); else call.reject("submit_failed", t.getException());
        });
    }

    private static JSObject row(LeaderboardScore s, String me) {
        JSObject r = new JSObject();
        String id = s.getScoreHolder() == null ? null : s.getScoreHolder().getPlayerId();
        r.put("rank", s.getRank());   // -1: not known (the player keeps the profile to themselves)
        r.put("name", s.getScoreHolderDisplayName());
        r.put("best", s.getRawScore());
        r.put("me", me != null && me.equals(id));
        return r;
    }

    /** The first players of the world (everyone, all time) and this player's own place: { rows: [{ rank, name, best, me }], own: { … } or missing }. */
    @PluginMethod
    public void topScores(PluginCall call) {
        if (!ready) { call.reject("not_configured"); return; }
        final int n = (int) Math.max(1, Math.min(25, num(call, "count", 10)));
        final String board = res("leaderboard_best_stage");
        final int all = LeaderboardVariant.TIME_SPAN_ALL_TIME, everyone = LeaderboardVariant.COLLECTION_PUBLIC;
        final LeaderboardsClient lc = PlayGames.getLeaderboardsClient(getActivity());
        PlayGames.getPlayersClient(getActivity()).getCurrentPlayerId().addOnCompleteListener(p -> {
            final String me = p.isSuccessful() ? p.getResult() : null;
            lc.loadTopScores(board, all, everyone, n, true).addOnCompleteListener(t -> {
                if (!t.isSuccessful() || t.getResult() == null || t.getResult().get() == null) { call.reject("load_failed", t.getException()); return; }
                final JSObject r = new JSObject();
                LeaderboardsClient.LeaderboardScores top = t.getResult().get();
                try {
                    JSArray rows = new JSArray();
                    for (LeaderboardScore s : top.getScores()) rows.put(row(s, me));
                    r.put("rows", rows);
                } catch (Exception e) {
                    call.reject("load_failed", e); return;
                } finally {
                    top.release();
                }
                lc.loadCurrentPlayerLeaderboardScore(board, all, everyone).addOnCompleteListener(o -> {
                    try {
                        LeaderboardScore s = o.isSuccessful() && o.getResult() != null ? o.getResult().get() : null;
                        if (s != null) { JSObject own = row(s, me); own.put("me", true); r.put("own", own); }
                    } catch (Exception e) { /* the list alone is worth showing */ }
                    call.resolve(r);
                });
            });
        });
    }

    private static final String SAVE_SLOT = "shuriken-squad-save";

    /**
     * The cloud save: resolves { data, modified }. The slot is opened with "create if missing", so a player
     * without a cloud save gets data "" (not an error); any real failure rejects, and the JS side then never writes,
     * so a failed read can not lead to a fresh save replacing a good one in the cloud.
     */
    @PluginMethod
    public void loadSave(PluginCall call) {
        if (!ready) { call.reject("not_configured"); return; }
        SnapshotsClient sc = PlayGames.getSnapshotsClient(getActivity());
        sc.open(SAVE_SLOT, true, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED).addOnCompleteListener(t -> {
            if (!t.isSuccessful() || t.getResult() == null || t.getResult().isConflict() || t.getResult().getData() == null) {
                call.reject("open_failed", t.getException()); return;
            }
            Snapshot s = t.getResult().getData();
            try {
                byte[] b = s.getSnapshotContents().readFully();
                JSObject r = new JSObject();
                r.put("data", b == null ? "" : new String(b, StandardCharsets.UTF_8));
                r.put("modified", s.getMetadata().getLastModifiedTimestamp());
                sc.discardAndClose(s);
                call.resolve(r);
            } catch (Exception e) {
                sc.discardAndClose(s);
                call.reject("read_failed", e);
            }
        });
    }

    /** Writes the save JSON into the slot; desc and played (ms) show in the player's Play Games saved-games list. */
    @PluginMethod
    public void writeSave(PluginCall call) {
        if (!ready) { call.reject("not_configured"); return; }
        String data = call.getString("data");
        if (data == null || data.isEmpty()) { call.reject("no_data"); return; }
        String desc = call.getString("desc", "Shuriken Squad");
        long played = num(call, "played", 0);
        SnapshotsClient sc = PlayGames.getSnapshotsClient(getActivity());
        sc.open(SAVE_SLOT, true, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED).addOnCompleteListener(t -> {
            if (!t.isSuccessful() || t.getResult() == null || t.getResult().isConflict() || t.getResult().getData() == null) {
                call.reject("open_failed", t.getException()); return;
            }
            Snapshot s = t.getResult().getData();
            try {
                s.getSnapshotContents().writeBytes(data.getBytes(StandardCharsets.UTF_8));
                SnapshotMetadataChange.Builder ch = new SnapshotMetadataChange.Builder().setDescription(desc);
                if (played > 0) ch.setPlayedTimeMillis(played);
                sc.commitAndClose(s, ch.build()).addOnCompleteListener(c -> {
                    if (c.isSuccessful()) call.resolve(); else call.reject("commit_failed", c.getException());
                });
            } catch (Exception e) {
                sc.discardAndClose(s);
                call.reject("write_failed", e);
            }
        });
    }

    @PluginMethod
    public void showLeaderboard(PluginCall call) {
        if (!ready) { call.reject("not_configured"); return; }
        PlayGames.getLeaderboardsClient(getActivity()).getLeaderboardIntent(res("leaderboard_best_stage"), LeaderboardVariant.TIME_SPAN_ALL_TIME, LeaderboardVariant.COLLECTION_PUBLIC)   // everyone, all time: "today" is empty most of the time
            .addOnSuccessListener(intent -> { getActivity().startActivityForResult(intent, 9004); call.resolve(); })
            .addOnFailureListener(e -> call.reject("not_signed_in"));
    }
}
