package dev.axxia.xx;
import android.os.Handler;
import android.os.Looper;
import androidx.media3.common.Player;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.C;
final class DiscordPresence implements Player.Listener {
 private static final boolean available;
 static {boolean ok=false;try{System.loadLibrary("xx_presence");ok=true;}catch(LinkageError e){android.util.Log.w("XXPresence","SDK unavailable",e);}available=ok;}
 private static native void init();
 private static native void pump();
 private static native void clear();
 private static native void update(String title,String vocalist,String cover,long start,long end);
 private final Player player;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private String last="";
 private long lastStart=0;
 private final Runnable tick=new Runnable(){public void run(){if(!available)return;pump();publish();handler.postDelayed(this,250);}};
 private boolean initialized=false;
 DiscordPresence(Player p){player=p;}
 void enable(){if(!available||initialized)return;init();initialized=true;player.addListener(this);handler.post(tick);}
 @Override public void onEvents(Player p,Player.Events events){publish();}
 private void publish(){if(!initialized)return;if(!player.isPlaying()||player.getCurrentMediaItem()==null){if(!last.isEmpty()){clear();last="";}return;}
 MediaMetadata m=player.getMediaMetadata();String title=m.title==null?"":m.title.toString();String vocalist=m.artist==null?"":m.artist.toString();String cover=m.artworkUri==null?"":m.artworkUri.toString();
 long start=System.currentTimeMillis()-player.getCurrentPosition();long duration=player.getDuration();String key=player.getCurrentMediaItem().mediaId+"|"+title+"|"+vocalist+"|"+cover;
 if(key.equals(last)&&Math.abs(start-lastStart)<2000)return;
 last=key;lastStart=start;update(title,vocalist,cover,start,duration==C.TIME_UNSET?0:start+duration);}
 void close(){handler.removeCallbacks(tick);player.removeListener(this);if(initialized)clear();}
}
