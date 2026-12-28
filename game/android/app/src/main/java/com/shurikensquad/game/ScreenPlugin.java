package com.shurikensquad.game;

import android.app.Activity;
import android.os.Build;
import android.view.RoundedCorner;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The game fills the whole phone: no clock bar at the top, no navigation bar at the bottom (a swipe from the edge shows
 * them for a moment). The picture runs on behind the camera hole; edges() tells the page how far the hole, the round
 * corners and any bar that has to stay (split screen) reach in, so the texts keep clear of them (features/native.js,
 * ui/hud.css --safe-*). Capacitor's own SystemBars handling is off (capacitor.config.json): on WebViews older than 140 it
 * left a dark band at the top and the bottom instead.
 */
@CapacitorPlugin(name = "Screen")
public class ScreenPlugin extends Plugin {
    private JSObject edges = new JSObject();

    static void fill(Activity a) {
        Window w = a.getWindow();
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(w, w.getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override
    public void load() {
        getActivity().runOnUiThread(() -> {
            View decor = getActivity().getWindow().getDecorView();
            ViewCompat.setOnApplyWindowInsetsListener(decor, (v, in) -> {
                measure(in);
                return ViewCompat.onApplyWindowInsets(v, in);
            });
            fill(getActivity());
            ViewCompat.requestApplyInsets(decor);
        });
    }

    private void measure(WindowInsetsCompat in) {
        Insets i = in.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
        int round = 0;
        if (Build.VERSION.SDK_INT >= 31) {
            WindowInsets raw = in.toWindowInsets();
            for (int p = 0; raw != null && p < 4; p++) {
                RoundedCorner c = raw.getRoundedCorner(p);
                if (c != null) round = Math.max(round, c.getRadius());
            }
        }
        float d = getActivity().getResources().getDisplayMetrics().density;
        JSObject e = new JSObject();
        e.put("t", Math.round(Math.max(i.top, round * 0.2f) / d));
        e.put("r", Math.round(i.right / d));
        e.put("b", Math.round(Math.max(i.bottom, round * 0.2f) / d));
        e.put("l", Math.round(i.left / d));
        if (e.toString().equals(edges.toString())) return;
        edges = e;
        notifyListeners("edges", e);
    }

    @PluginMethod
    public void edges(PluginCall call) {
        call.resolve(edges);
    }
}
