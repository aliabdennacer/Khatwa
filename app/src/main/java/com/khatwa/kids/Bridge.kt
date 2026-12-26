package com.khatwa.kids

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.MediaPlayer
import android.media.MediaRecorder
import android.os.Build
import android.os.PowerManager
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONObject
import java.io.File
import java.util.Locale

/**
 * What the page can ask the phone to do: keep the saved state, speak Arabic,
 * and record or play family voices. Everything stays in the app's private storage.
 */
class Bridge(private val activity: Activity, private val web: WebView) {

    private val prefs = activity.getSharedPreferences("khatwa", Context.MODE_PRIVATE)
    private val voices = File(activity.filesDir, "voices").apply { mkdirs() }

    private var tts: TextToSpeech? = null
    @Volatile private var arabicVoice = false
    private var recorder: MediaRecorder? = null
    private var recordingId: String? = null
    private var player: MediaPlayer? = null

    init { startTts() }

    private fun ui(block: () -> Unit) = activity.runOnUiThread(block)

    fun emit(event: String, data: String = "") = ui {
        web.evaluateJavascript(
            "window.onNative && onNative(${JSONObject.quote(event)},${JSONObject.quote(data)})", null
        )
    }

    // ---- saved state ----
    @JavascriptInterface fun load(): String = prefs.getString("state", "") ?: ""
    @JavascriptInterface fun save(json: String) { prefs.edit().putString("state", json).apply() }

    // ---- Arabic speech ----
    private fun startTts() {
        tts = TextToSpeech(activity) { status -> ui { if (status == TextToSpeech.SUCCESS) setUpVoice() } }
    }

    private fun setUpVoice() {
        val t = tts ?: return
        val r = t.setLanguage(Locale("ar"))
        arabicVoice = r >= TextToSpeech.LANG_AVAILABLE
        t.setSpeechRate(0.8f)
        t.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(id: String?) {}
            override fun onDone(id: String?) = emit("spoken")
            @Deprecated("Deprecated in Java") override fun onError(id: String?) = emit("spoken")
        })
        emit("voice", if (arabicVoice) "1" else "0")
    }

    /** Called on resume: the parent may have just installed an Arabic voice. */
    fun refreshVoice() {
        if (!arabicVoice && tts != null) { tts?.shutdown(); startTts() }
    }

    @JavascriptInterface fun hasVoice(): Boolean = arabicVoice

    @JavascriptInterface fun speak(text: String) = ui {
        if (arabicVoice && recorder == null) tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "k")
    }

    @JavascriptInterface fun openVoiceSettings() = ui {
        try {
            activity.startActivity(Intent("com.android.settings.TTS_SETTINGS"))
        } catch (_: Exception) {
            try { activity.startActivity(Intent(android.provider.Settings.ACTION_SETTINGS)) } catch (_: Exception) {}
        }
    }

    // ---- family voices ----
    private fun file(id: String) = File(voices, id.replace(Regex("[^a-z0-9_]"), "") + ".m4a")

    @JavascriptInterface fun hasRecording(id: String): Boolean = file(id).exists()
    @JavascriptInterface fun deleteRecording(id: String) { file(id).delete() }

    @JavascriptInterface fun record(id: String) = ui {
        if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            activity.requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), 1)
            return@ui
        }
        stopAll()
        val part = File(voices, "part.tmp")
        try {
            @Suppress("DEPRECATION")
            val r = if (Build.VERSION.SDK_INT >= 31) MediaRecorder(activity) else MediaRecorder()
            recorder = r
            r.setAudioSource(MediaRecorder.AudioSource.MIC)
            r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
            r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            r.setAudioEncodingBitRate(96_000)
            r.setAudioSamplingRate(44_100)
            r.setMaxDuration(5 * 60 * 1000)
            r.setOnInfoListener { _, what, _ ->
                if (what == MediaRecorder.MEDIA_RECORDER_INFO_MAX_DURATION_REACHED) finishRecording()
            }
            r.setOutputFile(part.path)
            r.prepare()
            r.start()
            recordingId = id
            emit("recording", id)
        } catch (_: Exception) {
            recorder?.release(); recorder = null; recordingId = null
            emit("recordError")
        }
    }

    @JavascriptInterface fun stopRecording() = ui { finishRecording() }

    private fun finishRecording() {
        val r = recorder ?: return
        val id = recordingId
        recorder = null; recordingId = null
        // stop() throws when nothing was captured; the older recording is then kept.
        val ok = try { r.stop(); true } catch (_: Exception) { false }
        r.release()
        val part = File(voices, "part.tmp")
        if (ok && id != null) {
            file(id).delete()
            part.renameTo(file(id))
            emit("recorded", id)
        } else {
            part.delete()
            emit("recordError")
        }
    }

    @JavascriptInterface fun play(id: String, loop: Boolean) = ui {
        stopPlayer(); tts?.stop()
        if (recorder != null || !file(id).exists()) return@ui
        try {
            val p = MediaPlayer()
            player = p
            p.setWakeMode(activity, PowerManager.PARTIAL_WAKE_LOCK)
            p.setDataSource(file(id).path)
            p.isLooping = loop
            p.setOnCompletionListener { stopPlayer(); emit("played", id) }
            p.prepare()
            p.start()
            emit("playing", id)
        } catch (_: Exception) { stopPlayer(); emit("played", id) }
    }

    private fun stopPlayer() { player?.release(); player = null }

    private fun stopAll() { finishRecording(); stopPlayer(); tts?.stop() }

    @JavascriptInterface fun stop() = ui { stopAll() }

    /** Screen off keeps the recitation playing; leaving the app stops it. */
    fun onHidden() {
        finishRecording()
        tts?.stop()
        val screenOn = (activity.getSystemService(Context.POWER_SERVICE) as PowerManager).isInteractive
        if (screenOn && player != null) { stopPlayer(); emit("played") }
    }

    fun release() { stopAll(); tts?.shutdown(); tts = null }
}
