package com.abangmie.subsidy;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

/**
 * Semak harga minyak di latar belakang setiap 6 jam (12AM, 6AM, 12PM, 6PM waktu Malaysia),
 * walaupun app ditutup. Bila harga minggu baharu keluar, hantar notifikasi.
 */
public class PriceWorker extends Worker {

    private static final String API = "https://api.data.gov.my/data-catalogue?id=fuelprice&limit=10&sort=-date";
    private static final String PERIODIC = "subsidy-price-6h";
    private static final String NOW = "subsidy-price-now";
    private static final String CHANNEL = "harga_minyak";
    private static final long SLOT = 6L * 60 * 60 * 1000;
    private static final long MYT = 8L * 60 * 60 * 1000;

    public PriceWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    /** Dipanggil setiap kali app dibuka: pastikan jadual 6 jam aktif + semak sekali sekarang. */
    public static void schedule(Context ctx) {
        Constraints net = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
        long now = System.currentTimeMillis();
        long next = ((now + MYT) / SLOT + 1) * SLOT - MYT;
        long delay = next - now + 60_000L; // 1 minit selepas slot bermula

        PeriodicWorkRequest periodic = new PeriodicWorkRequest.Builder(PriceWorker.class, 6, TimeUnit.HOURS)
                .setInitialDelay(delay, TimeUnit.MILLISECONDS)
                .setConstraints(net)
                .build();
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(PERIODIC, ExistingPeriodicWorkPolicy.KEEP, periodic);

        OneTimeWorkRequest once = new OneTimeWorkRequest.Builder(PriceWorker.class).setConstraints(net).build();
        WorkManager.getInstance(ctx).enqueueUniqueWork(NOW, ExistingWorkPolicy.REPLACE, once);
    }

    @NonNull
    @Override
    public Result doWork() {
        HttpURLConnection con = null;
        try {
            con = (HttpURLConnection) new URL(API).openConnection();
            con.setConnectTimeout(20000);
            con.setReadTimeout(20000);
            con.setRequestProperty("Accept", "application/json");
            if (con.getResponseCode() != 200) return Result.retry();

            StringBuilder sb = new StringBuilder();
            try (InputStream in = con.getInputStream();
                 BufferedReader br = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) sb.append(line);
            }

            JSONArray arr = new JSONArray(sb.toString());
            JSONObject level = null, weekly = null;
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                String type = o.optString("series_type");
                if (level == null && "level".equals(type)) level = o;
                if (weekly == null && "change_weekly".equals(type)) weekly = o;
            }
            if (level == null) return Result.success();

            String date = level.optString("date");
            SharedPreferences sp = getApplicationContext().getSharedPreferences("prices", Context.MODE_PRIVATE);
            String last = sp.getString("lastDate", null);
            sp.edit().putString("lastDate", date).putLong("checkedAt", System.currentTimeMillis()).apply();

            // Kali pertama: simpan sebagai rujukan sahaja. Lepas tu, notifikasi bila tarikh harga baharu.
            if (last != null && date.compareTo(last) > 0) showNotification(level, weekly);
            return Result.success();
        } catch (Exception e) {
            return Result.retry();
        } finally {
            if (con != null) con.disconnect();
        }
    }

    private void showNotification(JSONObject level, JSONObject weekly) {
        Context ctx = getApplicationContext();
        if (Build.VERSION.SDK_INT >= 33
                && ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            return;
        }
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Harga minyak", NotificationManager.IMPORTANCE_DEFAULT));
        }

        double ron95 = level.optDouble("ron95", 0), ron97 = level.optDouble("ron97", 0), diesel = level.optDouble("diesel", 0);
        double c95 = weekly != null ? weekly.optDouble("ron95", 0) : 0;
        double c97 = weekly != null ? weekly.optDouble("ron97", 0) : 0;
        double cd = weekly != null ? weekly.optDouble("diesel", 0) : 0;

        String title = "Harga minyak baharu (" + level.optString("date") + ")";
        String body = "RON95 " + rm(ron95) + change(c95) + "\n"
                + "RON97 " + rm(ron97) + change(c97) + "\n"
                + "Bio Diesel " + rm(diesel) + change(cd) + "\n"
                + "Diesel B7 " + rm(diesel + 0.2) + change(cd);

        Intent open = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_fuel)
                .setColor(0xFFEE8A3C)
                .setContentTitle(title)
                .setContentText("RON95 " + rm(ron95) + change(c95))
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setContentIntent(pi)
                .setAutoCancel(true);
        try {
            NotificationManagerCompat.from(ctx).notify(1001, b.build());
        } catch (SecurityException ignored) {
        }
    }

    private static String rm(double v) {
        return String.format(Locale.US, "RM%.2f", v);
    }

    private static String change(double d) {
        if (Math.abs(d) < 0.005) return " (Kekal)";
        return String.format(Locale.US, " (%s RM%.2f)", d < 0 ? "Turun" : "Naik", Math.abs(d));
    }
}
