package dev.axxia.xx;
import android.app.PendingIntent;
import android.content.Intent;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.session.MediaSession;
import androidx.media3.session.MediaSessionService;

public class MusicService extends MediaSessionService {
 private ExoPlayer player;
 private DiscordPresence presence;
 private androidx.media3.datasource.cache.SimpleCache cache;
 private MediaSession session;
 @Override public void onCreate(){
  super.onCreate();
  cache=new androidx.media3.datasource.cache.SimpleCache(new java.io.File(getCacheDir(),"music"),new androidx.media3.datasource.cache.LeastRecentlyUsedCacheEvictor(512L*1024*1024),new androidx.media3.database.StandaloneDatabaseProvider(this));
  androidx.media3.datasource.cache.CacheDataSource.Factory source=new androidx.media3.datasource.cache.CacheDataSource.Factory().setCache(cache).setUpstreamDataSourceFactory(new androidx.media3.datasource.DefaultHttpDataSource.Factory()).setFlags(androidx.media3.datasource.cache.CacheDataSource.FLAG_IGNORE_CACHE_ON_ERROR);
  player=new ExoPlayer.Builder(this).setMediaSourceFactory(new androidx.media3.exoplayer.source.DefaultMediaSourceFactory(this).setDataSourceFactory(source)).build();
  player.setAudioAttributes(new AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build(),true);
  player.setHandleAudioBecomingNoisy(true);
  player.setWakeMode(C.WAKE_MODE_NETWORK);
  PendingIntent open=PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  session=new MediaSession.Builder(this,player).setSessionActivity(open).build();
  presence=new DiscordPresence(player);
 }
 @Override public MediaSession onGetSession(MediaSession.ControllerInfo controller){return session;}
 @Override public void onDestroy(){if(presence!=null)presence.close();if(session!=null)session.release();if(player!=null)player.release();if(cache!=null)cache.release();super.onDestroy();}
}
