package app.forge.uthandi;

import android.app.Activity;
import android.webkit.RenderProcessGoneDetail;
import android.widget.Button;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;

import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Full-screen Forge app. In packaged mode the whole game is served from the
 * APK's assets under a private https origin, so nothing goes to the network.
 */
public class MainActivity extends Activity {
    private static final String ORIGIN = "https://game.local";
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WebView.setWebContentsDebuggingEnabled(false);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setBlockNetworkLoads(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.setBackgroundColor(0xff08141d);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!local(uri)) return notFound();
                return fromAssets(uri, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !local(request.getUrl());
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view == web) {
                    web = null;
                    Button reload = new Button(MainActivity.this);
                    reload.setText("Graphics interrupted. Tap to restart Forge");
                    reload.setOnClickListener(v -> recreate());
                    setContentView(reload);
                }
                view.destroy();
                return true;
            }
        });
        // A fixed offline test route. No WebView debugging or script bridge.
        boolean benchmark = getIntent().getBooleanExtra("benchmark", false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(android.webkit.ConsoleMessage msg) {
                if (benchmark && msg.message().startsWith("FrameTest ")) {
                    android.util.Log.i("ForgeFrames", msg.message());
                    return true;
                }
                return super.onConsoleMessage(msg);
            }
        });
        setContentView(web);
        hideBars();
        web.loadUrl(ORIGIN + "/index.html" + (benchmark ? "#frames" : ""));
    }

    private static boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && "game.local".equals(uri.getAuthority());
    }

    /** Maps a URL under the private origin onto assets/game/, with byte ranges for video. */
    private WebResourceResponse fromAssets(Uri uri, WebResourceRequest request) {
        String path = uri.getPath();
        if (path == null || path.isEmpty() || path.equals("/")) path = "/index.html";
        if (path.contains("..")) return notFound();
        String name = "game" + path;
        AssetManager assets = getAssets();
        InputStream stream = null;
        try {
            stream = assets.open(name, AssetManager.ACCESS_STREAMING);
            long total = stream.available();
            String mime = mimeFor(path);
            String encoding = mime.startsWith("text/") || mime.contains("json") || mime.contains("javascript") || mime.contains("xml") ? "utf-8" : null;
            Map<String, String> headers = new HashMap<>();
            headers.put("Accept-Ranges", "bytes");
            headers.put("Cache-Control", "no-store");
            String range = null;
            for (Map.Entry<String,String> entry : request.getRequestHeaders().entrySet()) {
                if (entry.getKey().equalsIgnoreCase("Range")) range = entry.getValue();
            }
            if (range != null && range.startsWith("bytes=") && !range.contains(",")) {
                long start = -1, end = total - 1;
                String value = range.substring(6).trim();
                try {
                    int dash = value.indexOf('-');
                    if (dash == 0) {
                        start = Math.max(0, total - Long.parseLong(value.substring(1)));
                    } else if (dash > 0) {
                        if (dash + 1 < value.length()) end = Math.min(end, Long.parseLong(value.substring(dash+1)));
                        start = Long.parseLong(value.substring(0, dash));
                    }
                } catch (NumberFormatException invalid) { start = -1; }
                if (start < 0 || start > end) {
                    headers.put("Content-Range", "bytes */" + total);
                    stream.close();
                    return new WebResourceResponse("text/plain", "utf-8", 416, "Range Not Satisfiable", headers,
                        new ByteArrayInputStream(new byte[0]));
                }
                long length = end - start + 1;
                skipFully(stream, start);
                headers.put("Content-Range", "bytes " + start + "-" + end + "/" + total);
                headers.put("Content-Length", Long.toString(length));
                return new WebResourceResponse(mime, encoding, 206, "Partial Content", headers, new LimitedStream(stream, length));
            }
            headers.put("Content-Length", Long.toString(total));
            return new WebResourceResponse(mime, encoding, 200, "OK", headers, stream);
        } catch (IOException missing) {
            if (stream != null) try { stream.close(); } catch (IOException ignored) {}
            return notFound();
        }
    }

    private static void skipFully(InputStream stream, long count) throws IOException {
        while (count > 0) {
            long skipped = stream.skip(count);
            if (skipped <= 0) {
                if (stream.read() < 0) throw new IOException("Unexpected end of asset");
                skipped = 1;
            }
            count -= skipped;
        }
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null,
            new ByteArrayInputStream("Not found".getBytes(StandardCharsets.UTF_8)));
    }

    private static String mimeFor(String path) {
        String file = path.toLowerCase(Locale.ROOT);
        if (file.endsWith(".html")) return "text/html";
        if (file.endsWith(".js") || file.endsWith(".mjs")) return "text/javascript";
        if (file.endsWith(".css")) return "text/css";
        if (file.endsWith(".json") || file.endsWith(".webmanifest")) return "application/json";
        if (file.endsWith(".svg")) return "image/svg+xml";
        if (file.endsWith(".png")) return "image/png";
        if (file.endsWith(".webp")) return "image/webp";
        if (file.endsWith(".jpg") || file.endsWith(".jpeg")) return "image/jpeg";
        if (file.endsWith(".mp4")) return "video/mp4";
        if (file.endsWith(".webm")) return "video/webm";
        if (file.endsWith(".mp3")) return "audio/mpeg";
        if (file.endsWith(".ogg")) return "audio/ogg";
        if (file.endsWith(".wav")) return "audio/wav";
        if (file.endsWith(".woff2")) return "font/woff2";
        if (file.endsWith(".woff")) return "font/woff";
        if (file.endsWith(".glb")) return "model/gltf-binary";
        if (file.endsWith(".gltf")) return "model/gltf+json";
        if (file.endsWith(".ttf")) return "font/ttf";
        return "application/octet-stream";
    }

    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
                View.SYSTEM_UI_FLAG_FULLSCREEN |
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) hideBars();
    }

    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("(function(){const a=window.meridianApi;if(!a)return false;" +
            "if(a.powers.wheelVisible){a.powers.wheelOpen(false);return true;}" +
            "if(a.ui.mode==='play'){a.ui.pause();return true;}return false;})()",
            handled -> { if (!"true".equals(handled)) finish(); });
    }

    @Override
    protected void onPause() {
        if (web != null) {
            web.evaluateJavascript("if(window.meridianApi?.ui.mode==='play') meridianApi.ui.pause()", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            ((android.view.ViewGroup)web.getParent()).removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /** Caps how many bytes of an asset stream a ranged response may read. */
    private static final class LimitedStream extends InputStream {
        private final InputStream inner;
        private long left;

        LimitedStream(InputStream inner, long limit) {
            this.inner = inner;
            this.left = limit;
        }

        @Override
        public int read() throws IOException {
            if (left <= 0) return -1;
            int value = inner.read();
            if (value >= 0) left--;
            return value;
        }

        @Override
        public int read(byte[] buffer, int offset, int length) throws IOException {
            if (left <= 0) return -1;
            int read = inner.read(buffer, offset, (int) Math.min(length, left));
            if (read > 0) left -= read;
            return read;
        }

        @Override
        public void close() throws IOException {
            inner.close();
        }
    }
}
