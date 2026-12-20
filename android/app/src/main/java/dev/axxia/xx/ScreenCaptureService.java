package dev.axxia.xx;
import android.app.*;
import android.content.*;
import android.media.projection.*;
import android.os.*;
public class ScreenCaptureService extends Service {
 private MediaProjection projection;
 private final Handler handler=new Handler(Looper.getMainLooper());
 @Override public IBinder onBind(Intent intent){return null;}
 @Override public int onStartCommand(Intent intent,int flags,int startId){
  if(intent==null||"stop".equals(intent.getAction())){stopSelf();return START_NOT_STICKY;}
  if(projection!=null)return START_NOT_STICKY;
  NotificationManager manager=getSystemService(NotificationManager.class);
  manager.createNotificationChannel(new NotificationChannel("xx-live","XX! Live",NotificationManager.IMPORTANCE_LOW));
  PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,ScreenCaptureService.class).setAction("stop"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  Notification notification=new Notification.Builder(this,"xx-live").setSmallIcon(android.R.drawable.ic_menu_camera).setContentTitle("XX! screen capture").setContentText("Capture session active").setOngoing(true).addAction(new Notification.Action.Builder(null,"Stop",stop).build()).build();
  startForeground(420,notification,android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
  try{
   Intent data=intent.getParcelableExtra("projection");
   if(data==null){stopSelf();return START_NOT_STICKY;}
   projection=getSystemService(MediaProjectionManager.class).getMediaProjection(Activity.RESULT_OK,data);
   if(projection==null){stopSelf();return START_NOT_STICKY;}
   projection.registerCallback(new MediaProjection.Callback(){@Override public void onStop(){stopSelf();}},handler);
  }catch(Exception e){stopSelf();}
  return START_NOT_STICKY;
 }
 @Override public void onDestroy(){MediaProjection p=projection;projection=null;if(p!=null)p.stop();stopForeground(STOP_FOREGROUND_REMOVE);super.onDestroy();}
}
