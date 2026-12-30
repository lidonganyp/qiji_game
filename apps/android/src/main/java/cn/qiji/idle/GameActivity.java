package cn.qiji.idle;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.net.http.SslError;
import android.os.Bundle;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.SslErrorHandler;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.TextView;

import java.io.ByteArrayInputStream;

public final class GameActivity extends Activity {
    private FrameLayout frame;
    private View panel, spinner, resume;
    private TextView status;
    private EditText address;
    private Button start;
    private boolean debug, loading;
    private WebView game;
    private final Runnable timeout = () -> fail(game, "连接超时。请检查网络、服务器和系统 WebView 版本。");

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.game);
        frame = findViewById(R.id.frame);
        panel = findViewById(R.id.panel);
        spinner = findViewById(R.id.spinner);
        status = findViewById(R.id.status);
        address = findViewById(R.id.address);
        start = findViewById(R.id.start);
        resume = findViewById(R.id.resume);
        debug = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        start.setOnClickListener(v -> connect());
        resume.setOnClickListener(v -> showGame());
        address.setOnEditorActionListener((v, action, event) -> {
            if (action != EditorInfo.IME_ACTION_GO) return false;
            connect();
            return true;
        });
        String server = debug ? getPreferences(MODE_PRIVATE).getString("origin", "") : Server.ORIGIN;
        address.setText(server);
        if (server.isEmpty()) showPanel("输入可信的游戏服务器地址。局域网 HTTP 仅供测试。", "进入游戏");
        else connect();
    }

    private void showPanel(String message, String label) {
        status.setText(message);
        panel.setVisibility(View.VISIBLE);
        if (game != null) game.setVisibility(View.INVISIBLE);
        address.setVisibility(debug && !loading ? View.VISIBLE : View.GONE);
        start.setText(label);
        start.setVisibility(loading ? View.GONE : View.VISIBLE);
        spinner.setVisibility(loading ? View.VISIBLE : View.GONE);
        resume.setVisibility(game != null && !loading ? View.VISIBLE : View.GONE);
    }

    private void showGame() {
        panel.setVisibility(View.GONE);
        game.setVisibility(View.VISIBLE);
        game.requestFocus();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void connect() {
        if (loading) return;
        Endpoint site = Endpoint.parse(debug ? address.getText().toString() : Server.ORIGIN, debug);
        if (site == null) {
            showPanel("请输入 HTTPS 根地址，或本机、局域网的 HTTP 地址。", "重新连接");
            return;
        }
        getSystemService(InputMethodManager.class).hideSoftInputFromWindow(address.getWindowToken(), 0);
        discard();
        loading = true;
        showPanel("正在连接星辉之境…", "");
        try {
            WebView browser = new WebView(this);
            game = browser;
            frame.addView(browser, 0, new FrameLayout.LayoutParams(-1, -1));
            WebSettings settings = browser.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setGeolocationEnabled(false);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            settings.setJavaScriptCanOpenWindowsAutomatically(false);
            settings.setSupportMultipleWindows(false);
            settings.setTextZoom(100);
            CookieManager.getInstance().setAcceptThirdPartyCookies(browser, false);
            browser.setDownloadListener((url, agent, disposition, mime, length) -> {});
            browser.setWebViewClient(new GameClient(site));
            frame.postDelayed(timeout, 30000);
            browser.loadUrl(site.origin + Endpoint.PAGE);
        } catch (RuntimeException unavailable) {
            fail(game, "无法启动系统 WebView。请启用或更新后重试。");
        }
    }

    private void discard() {
        frame.removeCallbacks(timeout);
        loading = false;
        if (game == null) return;
        WebView old = game;
        game = null;
        frame.removeView(old);
        old.destroy();
    }

    private void fail(WebView sender, String message) {
        if (sender != game) return;
        discard();
        showPanel(message, "重新连接");
    }

    private final class GameClient extends WebViewClient {
        private final Endpoint site;
        GameClient(Endpoint site) { this.site = site; }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
            return !request.isForMainFrame() || !site.allows(request.getUrl().toString(), true);
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
            if (site.allows(request.getUrl().toString(), request.isForMainFrame())) return null;
            return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden", null,
                new ByteArrayInputStream(new byte[0]));
        }

        @Override public void onReceivedSslError(WebView v, SslErrorHandler handler, SslError error) {
            handler.cancel();
            fail(v, "服务器证书验证失败。请检查服务器地址和设备时间。");
        }

        @Override public void onReceivedError(WebView v, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) fail(v, "无法连接。请确认手机能访问游戏服务器。");
        }

        @Override public void onReceivedHttpError(WebView v, WebResourceRequest request, WebResourceResponse r) {
            if (request.isForMainFrame()) fail(v, "服务器返回 " + r.getStatusCode() + "。请确认已发布 /idle.html。");
        }

        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
            fail(v, "游戏页面已停止运行，请重新连接。");
            return true;
        }

        @Override public void onPageFinished(WebView v, String url) {
            if (!site.allows(url, true)) {
                fail(v, "该页面不属于当前游戏服务器。");
                return;
            }
            checkScene(v);
        }

        // 主文档可能先于登录界面返回。等待 H5 首次绘制，旧连接的回调不得关闭新连接的提示。
        private void checkScene(WebView v) {
            if (v != game || !loading) return;
            v.evaluateJavascript("!!document.querySelector('#stage #scene > *')", ready -> {
                if (v != game || !loading) return;
                if (!"true".equals(ready)) {
                    frame.postDelayed(() -> checkScene(v), 400);
                    return;
                }
                frame.removeCallbacks(timeout);
                loading = false;
                if (debug) getPreferences(MODE_PRIVATE).edit().putString("origin", site.origin).apply();
                address.setText(site.origin);
                showGame();
            });
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN);
    }

    @Override public void onBackPressed() {
        if (loading) {
            discard();
            showPanel("已取消连接。", "重新连接");
        } else if (panel.getVisibility() == View.GONE) {
            showPanel(debug ? "继续游戏或连接其他服务器。再次返回可退出。" : "再次返回可退出。", "重新连接");
        } else finish();
    }

    @Override protected void onPause() {
        if (game != null) game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
    }

    @Override protected void onDestroy() {
        discard();
        super.onDestroy();
    }
}
