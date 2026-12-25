package com.shurikensquad.game;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebSettings;

import androidx.activity.EdgeToEdge;
import androidx.core.splashscreen.SplashScreen;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // The launch theme (AppTheme.NoActionBarLaunch) is only for the start-up picture. From here on the game's own
        // theme counts, and it must be in place before anything touches the window: the first look at the window fixes
        // its layout. Until 1.0.63 EdgeToEdge looked at it first, while the launch theme was still on, so Android built
        // the window with its title bar ("Shu..." and the squashed start-up picture over the top of the game).
        SplashScreen.installSplashScreen(this);
        setTheme(R.style.AppTheme_NoActionBar);
        registerPlugin(PlayGamesPlugin.class);   // local plugin: stage leaderboard, cloud save (Google Play Games)
        registerPlugin(ClockPlugin.class);       // local plugin: time that changing the phone's date does not move
        registerPlugin(ScreenPlugin.class);      // local plugin: full screen, and where the camera hole is
        registerPlugin(UpdatePlugin.class);      // local plugin: Google Play's own page when a newer version is out
        registerPlugin(SharePlugin.class);       // local plugin: the squad's picture for friends
        super.onCreate(savedInstanceState);
        // Android 15+ draws apps edge to edge; opt in explicitly, camera hole included (ScreenPlugin hides the bars)
        EdgeToEdge.enable(this);
        if (getSupportActionBar() != null) getSupportActionBar().hide();
        // phones stay in portrait; tablets, foldables and Chromebooks may rotate and resize freely (the game keeps a
        // centred portrait column on wide screens, game.js colBox), as Google Play asks for large screens
        if (getResources().getConfiguration().smallestScreenWidthDp < 600) {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        }
        // an idle game keeps playing while you watch: the screen stays on while the app is in front, and the game's own
        // power-save screen (features/powersave.js) dims it instead of the phone's screen timeout
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // the music changes by itself (a new zone, a boss arriving): the WebView must not wait for a tap to start a
        // new track, or the music stops at every boss
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebSettings settings = getBridge().getWebView().getSettings();
            settings.setMediaPlaybackRequiresUserGesture(false);
            // the letters are pixel art in boxes of their own size. A WebView starts with the text size set on the phone
            // ("large" is 115 to 130 %) and blows them up by as much: blurred, and out of their boxes
            settings.setTextZoom(100);
        }
    }

    // Android brings its bars back after an ad, a purchase sheet or a look at another app: away with them again
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) ScreenPlugin.fill(this);
    }
}
