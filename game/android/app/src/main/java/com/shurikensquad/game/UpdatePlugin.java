package com.shurikensquad.game;

import android.app.Activity;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.model.AppUpdateType;

/**
 * A newer version of the game on Google Play (JS side: features/native.js).
 *  - check(): is there one? state 1 = no, 2 = yes, 3 = one was begun and broken off. Fails without a connection and on a
 *    copy that did not come from Google Play; the game then simply goes on.
 *  - start(): Google's own full-screen "update" page, in the phone's language. It loads and installs the new version and
 *    starts the game again. When the player declines, ok is false and the version on the phone goes on.
 */
@CapacitorPlugin(name = "Update")
public class UpdatePlugin extends Plugin {
    private AppUpdateManager manager;
    private AppUpdateInfo info;   // good for one start() only
    private ActivityResultLauncher<IntentSenderRequest> page;
    private PluginCall waiting;

    @Override
    public void load() {
        manager = AppUpdateManagerFactory.create(getContext());
        page = bridge.registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), r -> {
            if (waiting == null) return;
            JSObject o = new JSObject();
            o.put("ok", r.getResultCode() == Activity.RESULT_OK);
            waiting.resolve(o);
            waiting = null;
        });
    }

    @PluginMethod
    public void check(PluginCall call) {
        manager.getAppUpdateInfo().addOnSuccessListener(i -> {
            info = i;
            JSObject o = new JSObject();
            o.put("state", i.updateAvailability());
            o.put("can", i.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE));
            o.put("version", i.availableVersionCode());
            call.resolve(o);
        }).addOnFailureListener(e -> call.reject(String.valueOf(e.getMessage())));
    }

    @PluginMethod
    public void start(PluginCall call) {
        AppUpdateInfo i = info;
        info = null;
        if (i == null || waiting != null) { call.reject("no update to start"); return; }
        waiting = call;
        getActivity().runOnUiThread(() -> {
            boolean open = false;
            try {
                open = manager.startUpdateFlowForResult(i, page, AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build());
            } catch (Exception e) { /* the page could not be opened */ }
            if (!open) { waiting = null; call.reject("the update page did not open"); }
        });
    }
}
