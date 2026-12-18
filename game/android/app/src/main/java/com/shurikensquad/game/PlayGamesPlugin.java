package com.shurikensquad.game;

import android.content.Intent;
import android.text.TextUtils;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.PlayGamesSdk;
import com.google.android.gms.games.SnapshotsClient;
import com.google.android.gms.games.snapshot.Snapshot;
import com.google.android.gms.games.snapshot.SnapshotMetadataChange;

import java.nio.charset.StandardCharsets;

/**
 * Google Play Games (v2): the stage leaderboard (sign-in, score submit, the leaderboard screen; JS side
 * features/ranking.js) and the cloud save (one Saved Games slot holding the save JSON; JS side features/gpsave.js).
 * Stays switched off until res/values/games-ids.xml holds the game's Play Games project id and leaderboard id
 * (Play Console > Play Games Services).
 */
@CapacitorPlugin(name = "PlayGames")
public class PlayGamesPlugin extends Plugin {
    private boolean ready = false;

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
        Long score = call.getLong("score");
        if (score == null || score < 1) { call.reject("bad_score"); return; }
        PlayGames.getLeaderboardsClient(getActivity()).submitScore(res("leaderboard_best_stage"), score);
        call.resolve();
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
        Long played = call.getLong("played", 0L);
        SnapshotsClient sc = PlayGames.getSnapshotsClient(getActivity());
        sc.open(SAVE_SLOT, true, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED).addOnCompleteListener(t -> {
            if (!t.isSuccessful() || t.getResult() == null || t.getResult().isConflict() || t.getResult().getData() == null) {
                call.reject("open_failed", t.getException()); return;
            }
            Snapshot s = t.getResult().getData();
            try {
                s.getSnapshotContents().writeBytes(data.getBytes(StandardCharsets.UTF_8));
                SnapshotMetadataChange.Builder ch = new SnapshotMetadataChange.Builder().setDescription(desc);
                if (played != null && played > 0) ch.setPlayedTimeMillis(played);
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
        PlayGames.getLeaderboardsClient(getActivity()).getLeaderboardIntent(res("leaderboard_best_stage"))
            .addOnSuccessListener(intent -> { getActivity().startActivityForResult(intent, 9004); call.resolve(); })
            .addOnFailureListener(e -> call.reject("not_signed_in"));
    }
}
