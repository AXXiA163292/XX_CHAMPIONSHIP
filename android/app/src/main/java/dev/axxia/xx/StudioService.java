package dev.axxia.xx;

import android.app.*;
import android.content.Intent;
import android.os.*;

public final class StudioService extends Service {
    private PowerManager.WakeLock wake;

    @Override public void onCreate() {
        super.onCreate();
        Notification.Builder builder;
        if (Build.VERSION.SDK_INT >= 26) {
            getSystemService(NotificationManager.class).createNotificationChannel(
                new NotificationChannel("xx_studio", "Live Studio", NotificationManager.IMPORTANCE_LOW));
            builder = new Notification.Builder(this, "xx_studio");
        } else {
            builder = new Notification.Builder(this);
        }
        Intent resume = new Intent(this, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        startForeground(1743, builder.setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle("XX! Live Studio").setContentText("Return to the broadcast")
            .setContentIntent(PendingIntent.getActivity(this, 1743, resume, PendingIntent.FLAG_IMMUTABLE))
            .setOngoing(true).build());
        wake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "XX:LiveStudio");
        wake.acquire();
    }

    @Override public int onStartCommand(Intent intent, int flags, int id) { return START_NOT_STICKY; }
    @Override public IBinder onBind(Intent intent) { return null; }
    @Override public void onDestroy() {
        if (wake != null && wake.isHeld()) wake.release();
        super.onDestroy();
    }
}
