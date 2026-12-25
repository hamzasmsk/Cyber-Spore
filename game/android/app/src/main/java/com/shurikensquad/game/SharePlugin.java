package com.shurikensquad.game;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;

import androidx.core.content.FileProvider;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/**
 * The squad's picture for friends (JS side: features/share.js).
 *  - send({ png, text, title }): opens the phone's own share sheet with the picture (base64) and the words. Whom it goes to,
 *    and whether it goes at all, is the player's choice there; the game does not learn it. The picture lies in the app's
 *    cache, always under the same name, and only the app the player picks may read it.
 */
@CapacitorPlugin(name = "SharePicture")
public class SharePlugin extends Plugin {
    @PluginMethod
    public void send(PluginCall call) {
        String png = call.getString("png", ""), text = call.getString("text", ""), title = call.getString("title", "");
        try {
            File dir = new File(getContext().getCacheDir(), "share");
            if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("no room for the picture");
            File file = new File(dir, "shuriken-squad.png");
            try (FileOutputStream out = new FileOutputStream(file)) { out.write(Base64.decode(png, Base64.DEFAULT)); }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_TEXT, text);
            send.setClipData(ClipData.newRawUri("", uri));   // the sheet shows the picture itself above the apps
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent sheet = Intent.createChooser(send, title);
            sheet.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().runOnUiThread(() -> {
                try {
                    getActivity().startActivity(sheet);
                    call.resolve();
                } catch (RuntimeException e) { call.reject(String.valueOf(e.getMessage())); }
            });
        } catch (IOException | RuntimeException e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }
}
