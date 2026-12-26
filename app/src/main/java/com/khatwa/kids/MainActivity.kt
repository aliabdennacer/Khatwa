package com.khatwa.kids

import android.annotation.SuppressLint
import android.app.Activity
import android.os.Bundle
import android.view.View
import android.view.WindowInsets
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout

/** Hosts the offline app that lives in assets/www. */
class MainActivity : Activity() {

    private lateinit var web: WebView
    private lateinit var bridge: Bridge

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this)
        val root = FrameLayout(this)
        root.setBackgroundColor(getColor(R.color.sky))
        root.addView(web)
        // Android 15 draws edge to edge, so keep the page clear of the system bars and keyboard.
        root.setOnApplyWindowInsetsListener { v: View, insets: WindowInsets ->
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                val i = insets.getInsets(
                    WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime()
                )
                v.setPadding(i.left, i.top, i.right, i.bottom)
                WindowInsets.CONSUMED
            } else {
                @Suppress("DEPRECATION")
                v.setPadding(
                    insets.systemWindowInsetLeft, insets.systemWindowInsetTop,
                    insets.systemWindowInsetRight, insets.systemWindowInsetBottom
                )
                insets
            }
        }
        setContentView(root)

        web.settings.apply {
            javaScriptEnabled = true
            mediaPlaybackRequiresUserGesture = false
            textZoom = 100
        }
        web.overScrollMode = View.OVER_SCROLL_NEVER
        web.isLongClickable = false
        web.setOnLongClickListener { true }
        web.webViewClient = object : WebViewClient() {
            // The child can never be taken to another page.
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = true
        }
        bridge = Bridge(this, web)
        web.addJavascriptInterface(bridge, "Native")
        web.loadUrl("file:///android_asset/www/index.html")
    }

    @Deprecated("Kept for all supported Android versions")
    override fun onBackPressed() {
        web.evaluateJavascript("window.onNativeBack ? onNativeBack() : false") { handled ->
            if (handled != "true") moveTaskToBack(true)
        }
    }

    override fun onPause() {
        super.onPause()
        bridge.onHidden()
        web.evaluateJavascript("window.onNativePause && onNativePause()", null)
    }

    override fun onResume() {
        super.onResume()
        bridge.refreshVoice()
        web.evaluateJavascript("window.onNativeResume && onNativeResume()", null)
    }

    override fun onRequestPermissionsResult(code: Int, permissions: Array<out String>, results: IntArray) {
        super.onRequestPermissionsResult(code, permissions, results)
        val ok = results.isNotEmpty() && results[0] == android.content.pm.PackageManager.PERMISSION_GRANTED
        bridge.emit("micPermission", if (ok) "1" else "0")
    }

    override fun onDestroy() {
        bridge.release()
        web.destroy()
        super.onDestroy()
    }
}
