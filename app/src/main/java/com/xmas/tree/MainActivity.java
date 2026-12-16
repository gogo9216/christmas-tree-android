package com.xmas.tree;

import android.Manifest;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends Activity {
    private static final String START_URL = "https://appassets.androidplatform.net/assets/web/index.html";
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView = new WebView(this);
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // 장식 저장(localStorage)
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }
        });
        webView.addJavascriptInterface(new Bridge(), "Android");
        setContentView(webView);

        if (Build.VERSION.SDK_INT < 29 &&
                checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, 1);
        }

        if (savedInstanceState != null) webView.restoreState(savedInstanceState);
        else webView.loadUrl(START_URL);
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); webView.saveState(out); }
    @Override protected void onResume() {
        super.onResume(); webView.onResume();
        webView.evaluateJavascript("window.__onAppResume && window.__onAppResume()", null);
    }
    @Override protected void onPause() {
        // 백그라운드로 가면 캐롤도 잠시 멈춤
        webView.evaluateJavascript("window.__onAppPause && window.__onAppPause()", null);
        webView.onPause(); super.onPause();
    }
    @Override protected void onDestroy() { webView.destroy(); super.onDestroy(); }

    /** dataUrl(JPEG) 을 갤러리(Pictures/ChristmasTree)에 저장하고 Uri 를 돌려준다. */
    private Uri saveToGallery(String dataUrl, String name) throws Exception {
        String b64 = dataUrl.substring(dataUrl.indexOf(',') + 1);
        byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
        String fileName = name + ".jpg";

        if (Build.VERSION.SDK_INT >= 29) {
            ContentResolver cr = getContentResolver();
            ContentValues v = new ContentValues();
            v.put(MediaStore.Images.Media.DISPLAY_NAME, fileName);
            v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/ChristmasTree");
            v.put(MediaStore.Images.Media.IS_PENDING, 1);
            Uri uri = cr.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (uri == null) throw new Exception("MediaStore insert failed");
            try (OutputStream os = cr.openOutputStream(uri)) { os.write(bytes); }
            v.clear();
            v.put(MediaStore.Images.Media.IS_PENDING, 0);
            cr.update(uri, v, null, null);
            return uri;
        } else {
            File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), "ChristmasTree");
            if (!dir.exists() && !dir.mkdirs()) throw new Exception("폴더를 만들 수 없어요");
            File f = new File(dir, fileName);
            try (FileOutputStream os = new FileOutputStream(f)) { os.write(bytes); }
            ContentValues v = new ContentValues();
            v.put(MediaStore.Images.Media.DATA, f.getAbsolutePath());
            v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            MediaScannerConnection.scanFile(MainActivity.this, new String[]{f.getAbsolutePath()}, null, null);
            return uri != null ? uri : Uri.fromFile(f);
        }
    }

    private class Bridge {
        @JavascriptInterface
        public String savePhoto(String dataUrl, String name) {
            try {
                saveToGallery(dataUrl, name);
                return "ok";
            } catch (Exception e) {
                return e.getMessage() == null ? "error" : e.getMessage();
            }
        }

        @JavascriptInterface
        public void sharePhoto(String dataUrl, String name) {
            try {
                Uri uri = saveToGallery(dataUrl, name);
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("image/jpeg");
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.putExtra(Intent.EXTRA_TEXT, "🎄 Merry Christmas! 내가 꾸민 트리야");
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> startActivity(Intent.createChooser(send, "사진 공유")));
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "공유 실패: " + e.getMessage(), Toast.LENGTH_SHORT).show());
            }
        }
    }
}
