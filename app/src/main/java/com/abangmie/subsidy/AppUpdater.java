package com.abangmie.subsidy;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;
import android.widget.Toast;

import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;

import java.io.File;

/**
 * Muat turun APK versi baharu terus dalam app (DownloadManager) dan buka skrin "Install".
 * Pengguna tak perlu buka GitHub atau browser.
 */
public class AppUpdater {

    private static final String FILE_NAME = "Subsidy-update.apk";
    private final Activity act;
    private final DownloadManager dm;
    private long downloadId = -1;
    private boolean pendingInstall = false;

    private final BroadcastReceiver receiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            long id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1);
            if (id == downloadId && downloadId != -1 && status() == DownloadManager.STATUS_SUCCESSFUL) {
                install();
            }
        }
    };

    public AppUpdater(Activity activity) {
        act = activity;
        dm = (DownloadManager) activity.getSystemService(Context.DOWNLOAD_SERVICE);
        ContextCompat.registerReceiver(activity, receiver,
                new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE), ContextCompat.RECEIVER_EXPORTED);
    }

    public void release() {
        try {
            act.unregisterReceiver(receiver);
        } catch (Exception ignored) {
        }
    }

    private File apkFile() {
        return new File(act.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), FILE_NAME);
    }

    /** Mula muat turun APK dari URL GitHub Releases. */
    public void start(String url) {
        try {
            if (downloadId != -1) dm.remove(downloadId);
            File f = apkFile();
            if (f.exists()) //noinspection ResultOfMethodCallIgnored
                f.delete();
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url))
                    .setTitle("Kemaskini Subsidi")
                    .setDescription("Memuat turun versi baharu...")
                    .setMimeType("application/vnd.android.package-archive")
                    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
                    .setDestinationInExternalFilesDir(act, Environment.DIRECTORY_DOWNLOADS, FILE_NAME);
            downloadId = dm.enqueue(req);
        } catch (Exception e) {
            downloadId = -1;
            Toast.makeText(act, "Gagal mula muat turun", Toast.LENGTH_SHORT).show();
        }
    }

    private int status() {
        if (downloadId == -1) return -1;
        try (Cursor c = dm.query(new DownloadManager.Query().setFilterById(downloadId))) {
            if (c != null && c.moveToFirst()) {
                return c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
            }
        } catch (Exception ignored) {
        }
        return -1;
    }

    /** 0-100 = peratus siap, -1 = belum mula, -2 = gagal. */
    public int progress() {
        if (downloadId == -1) return -1;
        try (Cursor c = dm.query(new DownloadManager.Query().setFilterById(downloadId))) {
            if (c != null && c.moveToFirst()) {
                int st = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                if (st == DownloadManager.STATUS_SUCCESSFUL) return 100;
                if (st == DownloadManager.STATUS_FAILED) return -2;
                long done = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                long total = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                if (total <= 0) return 0;
                return (int) Math.min(99, done * 100 / total);
            }
        } catch (Exception ignored) {
        }
        return -2;
    }

    /** Buka skrin Install Android (minta izin "sumber tidak diketahui" kali pertama). */
    public void install() {
        File f = apkFile();
        if (!f.exists()) {
            Toast.makeText(act, "Fail kemaskini tiada. Cuba muat turun semula.", Toast.LENGTH_SHORT).show();
            return;
        }
        if (Build.VERSION.SDK_INT >= 26 && !act.getPackageManager().canRequestPackageInstalls()) {
            pendingInstall = true;
            Toast.makeText(act, "Sila benarkan \"Pasang app tidak diketahui\" untuk Subsidi, kemudian tekan kembali", Toast.LENGTH_LONG).show();
            act.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + act.getPackageName())));
            return;
        }
        Uri uri = FileProvider.getUriForFile(act, act.getPackageName() + ".fileprovider", f);
        Intent i = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            act.startActivity(i);
        } catch (Exception e) {
            Toast.makeText(act, "Tidak dapat membuka skrin pemasangan", Toast.LENGTH_SHORT).show();
        }
    }

    /** Dipanggil dari onResume: sambung pasang selepas pengguna beri izin. */
    public void onResume() {
        if (pendingInstall && (Build.VERSION.SDK_INT < 26 || act.getPackageManager().canRequestPackageInstalls())) {
            pendingInstall = false;
            install();
        }
    }
}
