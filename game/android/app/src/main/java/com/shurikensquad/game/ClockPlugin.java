package com.shurikensquad.game;

import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Time the player cannot set by hand (JS side: the clock in game.js). Daily rewards, the gem mine and timed boosts hang
 * on it; with the phone's own clock a date moved forward and back paid them again and again.
 *  - read(): milliseconds since the phone started (keeps running while it sleeps, no setting changes it) and which
 *    start this is, so the time known from the last network check carries on without a connection.
 *  - net(): the real time, from Android's own network clock or the Date header of a tiny request.
 */
@CapacitorPlugin(name = "Clock")
public class ClockPlugin extends Plugin {
    private static final String[] HOSTS = { "https://www.google.com/generate_204", "https://www.gstatic.com/generate_204", "https://cloudflare.com/cdn-cgi/trace" };

    private JSObject stamp() {
        JSObject r = new JSObject();
        int boot = -1;
        try { boot = Settings.Global.getInt(getContext().getContentResolver(), Settings.Global.BOOT_COUNT); } catch (Exception e) { /* not known on this phone */ }
        r.put("up", SystemClock.elapsedRealtime());
        r.put("boot", boot);
        r.put("wall", System.currentTimeMillis());
        return r;
    }

    @PluginMethod
    public void read(PluginCall call) {
        call.resolve(stamp());
    }

    @PluginMethod
    public void net(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33) {
            try {
                long t = SystemClock.currentNetworkTimeClock().millis();
                JSObject r = stamp(); r.put("time", t); call.resolve(r);
                return;
            } catch (Exception e) { /* no network time yet: ask a server */ }
        }
        new Thread(() -> {
            for (String host : HOSTS) {
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(host).openConnection();
                    c.setConnectTimeout(4000); c.setReadTimeout(4000); c.setUseCaches(false); c.setInstanceFollowRedirects(false);
                    c.getResponseCode();
                    long t = c.getDate();
                    if (t > 1700000000000L) { JSObject r = stamp(); r.put("time", t); call.resolve(r); return; }
                } catch (Exception e) { /* try the next one */
                } finally { if (c != null) c.disconnect(); }
            }
            call.reject("offline");
        }).start();
    }
}
