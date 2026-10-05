package com.gymtracker.nativebridge

import android.app.Activity
import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File

/**
 * Local JSON export / import.
 *
 * Export writes into the app's own external documents folder — no storage
 * permission needed on any supported API level — and returns both a plain path
 * and a `content://` URI so the file can be shared onward to Files, Drive, mail
 * or a USB drive. Import goes through the Storage Access Framework picker, which
 * is the only way to read an arbitrary user-chosen file on modern Android.
 */
class BackupModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext), ActivityEventListener {

  override fun getName(): String = NAME

  private val appContext: ReactApplicationContext get() = reactApplicationContext

  private val activity: Activity? get() = appContext.currentActivity

  private var pendingImport: Promise? = null

  init {
    reactContext.addActivityEventListener(this)
  }

  private fun backupDir(): File {
    val base = reactApplicationContext.getExternalFilesDir("backups")
        ?: File(reactApplicationContext.filesDir, "backups")
    if (!base.exists()) base.mkdirs()
    return base
  }

  @ReactMethod
  fun writeBackup(fileName: String, contents: String, promise: Promise) {
    try {
      val safeName = fileName.replace(Regex("[^A-Za-z0-9._-]"), "_")
      val file = File(backupDir(), safeName)
      file.writeText(contents, Charsets.UTF_8)
      val uri =
          FileProvider.getUriForFile(
              reactApplicationContext, "${reactApplicationContext.packageName}.fileprovider", file)
      val map = Arguments.createMap()
      map.putString("path", file.absolutePath)
      map.putString("uri", uri.toString())
      map.putString("name", file.name)
      map.putDouble("size", file.length().toDouble())
      promise.resolve(map)
    } catch (t: Throwable) {
      promise.reject("E_EXPORT", t.message, t)
    }
  }

  @ReactMethod
  fun shareBackup(fileName: String, promise: Promise) {
    try {
      val file = File(backupDir(), fileName)
      if (!file.exists()) {
        promise.reject("E_MISSING", "Backup file not found: $fileName")
        return
      }
      val uri =
          FileProvider.getUriForFile(
              reactApplicationContext, "${reactApplicationContext.packageName}.fileprovider", file)
      val send =
          Intent(Intent.ACTION_SEND).apply {
            type = "application/json"
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_SUBJECT, "Gym Tracker backup")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
          }
      val chooser = Intent.createChooser(send, "Save or share backup")
      val activity = this.activity
      if (activity == null) {
        promise.resolve(false)
      } else {
        activity.startActivity(chooser)
        promise.resolve(true)
      }
    } catch (t: Throwable) {
      promise.reject("E_SHARE", t.message, t)
    }
  }

  @ReactMethod
  fun pickBackup(promise: Promise) {
    val activity = this.activity
    if (activity == null) {
      promise.reject("E_NO_ACTIVITY", "No foreground activity")
      return
    }
    if (pendingImport != null) {
      promise.reject("E_BUSY", "A file picker is already open")
      return
    }
    pendingImport = promise
    try {
      val intent =
          Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(
                Intent.EXTRA_MIME_TYPES,
                arrayOf("application/json", "text/plain", "text/json", "application/octet-stream"))
          }
      activity.startActivityForResult(intent, REQUEST_PICK)
    } catch (t: Throwable) {
      pendingImport = null
      promise.reject("E_PICK", t.message, t)
    }
  }

  override fun onActivityResult(
      activity: Activity,
      requestCode: Int,
      resultCode: Int,
      data: Intent?,
  ) {
    if (requestCode != REQUEST_PICK) return
    val promise = pendingImport ?: return
    pendingImport = null
    val uri: Uri? = data?.data
    if (resultCode != Activity.RESULT_OK || uri == null) {
      promise.resolve(null)
      return
    }
    try {
      val contents =
          reactApplicationContext.contentResolver.openInputStream(uri)?.use { stream ->
            stream.readBytes().toString(Charsets.UTF_8)
          }
      if (contents == null) {
        promise.resolve(null)
        return
      }
      val map = Arguments.createMap()
      map.putString("contents", contents)
      map.putString("name", displayName(uri))
      promise.resolve(map)
    } catch (t: Throwable) {
      promise.reject("E_READ", t.message, t)
    }
  }

  override fun onNewIntent(intent: Intent) {
    // Not used.
  }

  private fun displayName(uri: Uri): String {
    return try {
      reactApplicationContext.contentResolver
          .query(uri, null, null, null, null)
          ?.use { cursor ->
            val index = cursor.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME)
            if (index >= 0 && cursor.moveToFirst()) cursor.getString(index) else uri.lastPathSegment
          }
          ?: uri.lastPathSegment
          ?: "backup.json"
    } catch (t: Throwable) {
      "backup.json"
    }
  }

  companion object {
    const val NAME = "GymBackup"
    private const val REQUEST_PICK = 9101
  }
}
