package dev.axxia.xx;
import android.content.ComponentName;
import android.webkit.JavascriptInterface;
import androidx.media3.common.*;
import androidx.media3.session.*;
import com.google.common.util.concurrent.ListenableFuture;
import org.json.*;
import java.util.ArrayList;
public class NativeMusic {
 private final MainActivity activity;
 private boolean closed;
 private MediaController controller;
 private final ListenableFuture<MediaController> future;
 private volatile String snapshot="{}";
 private final android.os.Handler handler=new android.os.Handler(android.os.Looper.getMainLooper());
 private final Runnable tick=new Runnable(){public void run(){publish();handler.postDelayed(this,500);}};
 NativeMusic(MainActivity a){activity=a;future=new MediaController.Builder(a,new SessionToken(a,new ComponentName(a,MusicService.class))).buildAsync();future.addListener(()->{if(closed)return;try{controller=future.get();controller.addListener(new Player.Listener(){@Override public void onEvents(Player p,Player.Events e){publish();}});publish();}catch(Exception ignored){}},handler::post);handler.post(tick);}
 @JavascriptInterface public boolean ready(){return !snapshot.equals("{}");}
 @JavascriptInterface public String state(){return snapshot;}
 private void publish(){if(controller==null)return;try{JSONObject o=new JSONObject();o.put("key",controller.getCurrentMediaItem()==null?"":controller.getCurrentMediaItem().mediaId);o.put("position",controller.getCurrentPosition()/1000.0);o.put("duration",Math.max(0,controller.getDuration())/1000.0);o.put("paused",!controller.getPlayWhenReady()||controller.getPlaybackState()==Player.STATE_ENDED);o.put("ended",controller.getPlaybackState()==Player.STATE_ENDED);o.put("loading",controller.getPlaybackState()==Player.STATE_BUFFERING);o.put("error",controller.getPlayerError()==null?"":controller.getPlayerError().getMessage());snapshot=o.toString();}catch(Exception ignored){}}
 @JavascriptInterface public void queue(String json,int index,boolean play,String repeat){queueAt(json,index,play,repeat,0);}
 @JavascriptInterface public void queueAt(String json,int index,boolean play,String repeat,double position){activity.runOnUiThread(()->{if(controller==null)return;try{JSONArray a=new JSONArray(json);ArrayList<MediaItem> items=new ArrayList<>();for(int i=0;i<a.length();i++){JSONObject x=a.getJSONObject(i);String url=x.getString("url");if(!url.startsWith("https://"))return;MediaMetadata.Builder meta=new MediaMetadata.Builder().setTitle(x.optString("title")).setArtist(x.optString("artist"));String cover=x.optString("cover");if(cover.startsWith("https://"))meta.setArtworkUri(android.net.Uri.parse(cover));items.add(new MediaItem.Builder().setMediaId(x.getString("key")).setUri(url).setMediaMetadata(meta.build()).build());}if(items.isEmpty())return;controller.setMediaItems(items,index,Math.max(0,(long)(position*1000)));setRepeat(repeat);controller.prepare();controller.setPlayWhenReady(play);publish();}catch(Exception ignored){}});}
 private void setRepeat(String r){controller.setRepeatMode("one".equals(r)?Player.REPEAT_MODE_ONE:"all".equals(r)?Player.REPEAT_MODE_ALL:Player.REPEAT_MODE_OFF);}
 @JavascriptInterface public void repeat(String r){activity.runOnUiThread(()->{if(controller!=null)setRepeat(r);});}
 @JavascriptInterface public void play(){activity.runOnUiThread(()->{if(controller!=null){if(controller.getPlaybackState()==Player.STATE_ENDED)controller.seekTo(0);controller.play();}});}
 @JavascriptInterface public void pause(){activity.runOnUiThread(()->{if(controller!=null)controller.pause();});}
 @JavascriptInterface public void stop(){activity.runOnUiThread(()->{if(controller!=null){controller.stop();controller.clearMediaItems();publish();}});}
 @JavascriptInterface public void seek(double s){activity.runOnUiThread(()->{if(controller!=null)controller.seekTo((long)(s*1000));});}
 void close(){if(closed)return;closed=true;handler.removeCallbacks(tick);controller=null;snapshot="{}";MediaController.releaseFuture(future);}
}
