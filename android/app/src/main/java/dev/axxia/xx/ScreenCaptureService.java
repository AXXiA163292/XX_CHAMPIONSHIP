package dev.axxia.xx;

import android.app.*;
import android.content.*;
import android.media.projection.MediaProjection;
import android.os.*;
import org.json.*;
import org.webrtc.*;
import java.net.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

/** Native video-only capture. Consent is consumed once by ScreenCapturerAndroid. */
public class ScreenCaptureService extends Service {
 private static final String HOME="https://xx.axxia163292.workers.dev";
 private static volatile String status="Idle";
 public static String status(){return status;}
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private final Handler handler=new Handler(Looper.getMainLooper());
 private volatile boolean stopping;
 private boolean started;
 private String broadcast,capture,cookie,sourceId,mediaToken;
 private PeerConnectionFactory factory;
 private PeerConnection peer;
 private EglBase egl;
 private SurfaceTextureHelper texture;
 private ScreenCapturerAndroid capturer;
 private VideoSource videoSource;
 private VideoTrack videoTrack;
 private CountDownLatch ice=new CountDownLatch(1);
 @Override public IBinder onBind(Intent intent){return null;}
 @Override public int onStartCommand(Intent intent,int flags,int startId){
  if(intent==null||"stop".equals(intent.getAction())){stopSelf();return START_NOT_STICKY;}
  if(started)return START_NOT_STICKY;
  started=true;status="Connecting";
  broadcast=intent.getStringExtra("broadcast");capture=intent.getStringExtra("capture");cookie=intent.getStringExtra("cookie");
  Intent consent=intent.getParcelableExtra("projection");
  if(broadcast==null||!broadcast.matches("[a-zA-Z0-9_-]{1,100}")||capture==null||!capture.matches("[a-zA-Z0-9_-]{1,80}")||cookie==null||consent==null){status="Capture unavailable";stopSelf();return START_NOT_STICKY;}
  NotificationManager manager=getSystemService(NotificationManager.class);
  manager.createNotificationChannel(new NotificationChannel("xx-live","XX! Live",NotificationManager.IMPORTANCE_LOW));
  PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,ScreenCaptureService.class).setAction("stop"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  Notification notification=new Notification.Builder(this,"xx-live").setSmallIcon(android.R.drawable.ic_menu_camera).setContentTitle("XX! screen broadcast").setContentText("Video capture active · Tap Stop to end").setOngoing(true).addAction(new Notification.Action.Builder(null,"Stop",stop).build()).build();
  if(Build.VERSION.SDK_INT>=29)startForeground(420,notification,android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);else startForeground(420,notification);
  worker.execute(()->{try{publish(consent);watchMembership();}catch(Exception e){if(!stopping)status="Capture failed: "+e.getMessage();handler.post(()->stopSelf());}});
  return START_NOT_STICKY;
 }
 private JSONObject request(String suffix,String method,JSONObject body)throws Exception{
  URL url=new URL(HOME+"/api/live/state?id="+URLEncoder.encode(broadcast,"UTF-8")+suffix);
  HttpURLConnection c=(HttpURLConnection)url.openConnection();
  try{
   c.setConnectTimeout(12000);c.setReadTimeout(12000);c.setInstanceFollowRedirects(false);c.setRequestMethod(method);c.setRequestProperty("Cookie",cookie);c.setRequestProperty("Origin",HOME);c.setRequestProperty("Accept","application/json");
   if(body!=null){c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");try(OutputStream out=c.getOutputStream()){out.write(body.toString().getBytes(StandardCharsets.UTF_8));}}
   int code=c.getResponseCode();if(code<200||code>=300)throw new IOException("Server "+code);
   try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] bytes=new byte[8192];int n;while((n=in.read(bytes))!=-1)out.write(bytes,0,n);return new JSONObject(out.toString("UTF-8"));}
  }finally{c.disconnect();}
 }
 private JSONObject media(JSONObject body)throws Exception{return request("&media=1","POST",body);}
 private String registeredSource()throws Exception{
  JSONObject s=request("","GET",null).getJSONObject("state").getJSONObject("session");
  if(!"live".equals(s.getString("mode")))return null;
  JSONArray arr=s.getJSONArray("sources");
  for(int i=0;i<arr.length();i++){String id=arr.getJSONObject(i).getString("id");if(id.endsWith(":"+capture)&&"screen".equals(arr.getJSONObject(i).getString("kind")))return id;}
  return null;
 }
 private void publish(Intent consent)throws Exception{
  sourceId=registeredSource();if(sourceId==null||stopping)throw new IOException("Capture registration expired");
  JSONObject session=media(new JSONObject().put("action","create").put("sourceId",sourceId));mediaToken=session.getString("token");
  PeerConnectionFactory.initialize(PeerConnectionFactory.InitializationOptions.builder(getApplicationContext()).createInitializationOptions());
  egl=EglBase.create();
  factory=PeerConnectionFactory.builder().setVideoEncoderFactory(new DefaultVideoEncoderFactory(egl.getEglBaseContext(),true,true)).setVideoDecoderFactory(new DefaultVideoDecoderFactory(egl.getEglBaseContext())).createPeerConnectionFactory();
  texture=SurfaceTextureHelper.create("XX-screen",egl.getEglBaseContext());
  capturer=new ScreenCapturerAndroid(consent,new MediaProjection.Callback(){@Override public void onStop(){handler.post(()->stopSelf());}});
  videoSource=factory.createVideoSource(true);capturer.initialize(texture,getApplicationContext(),videoSource.getCapturerObserver());
  // Games use landscape. Keep a fixed 720p surface when switching away from the portrait app.
  int width=1280,height=720;
  if(stopping)throw new IOException("Cancelled");capturer.startCapture(width,height,30);
  videoTrack=factory.createVideoTrack("screen",videoSource);
  PeerConnection.RTCConfiguration config=new PeerConnection.RTCConfiguration(Collections.singletonList(PeerConnection.IceServer.builder("stun:stun.cloudflare.com:3478").createIceServer()));config.sdpSemantics=PeerConnection.SdpSemantics.UNIFIED_PLAN;
  peer=factory.createPeerConnection(config,new PeerConnection.Observer(){
   public void onSignalingChange(PeerConnection.SignalingState s){}
   public void onIceConnectionChange(PeerConnection.IceConnectionState s){if(s==PeerConnection.IceConnectionState.CONNECTED||s==PeerConnection.IceConnectionState.COMPLETED)status="Broadcasting";else if(s==PeerConnection.IceConnectionState.FAILED){status="Connection lost";handler.post(()->stopSelf());}}
   public void onIceConnectionReceivingChange(boolean b){}
   public void onIceGatheringChange(PeerConnection.IceGatheringState s){if(s==PeerConnection.IceGatheringState.COMPLETE)ice.countDown();}
   public void onIceCandidate(IceCandidate candidate){}
   public void onIceCandidatesRemoved(IceCandidate[] candidates){}
   public void onAddStream(MediaStream stream){}
   public void onRemoveStream(MediaStream stream){}
   public void onDataChannel(DataChannel c){}
   public void onRenegotiationNeeded(){}
   public void onAddTrack(RtpReceiver receiver,MediaStream[] streams){}
  });
  if(peer==null)throw new IOException("WebRTC unavailable");
  RtpTransceiver tx=peer.addTransceiver(videoTrack,new RtpTransceiver.RtpTransceiverInit(RtpTransceiver.RtpTransceiverDirection.SEND_ONLY));
  RtpParameters params=tx.getSender().getParameters();if(!params.encodings.isEmpty()){params.encodings.get(0).maxBitrateBps=1500000;params.encodings.get(0).maxFramerate=30;tx.getSender().setParameters(params);}
  CompletableFuture<SessionDescription> offer=new CompletableFuture<>();peer.createOffer(new SdpAdapter(){@Override public void onCreateSuccess(SessionDescription description){offer.complete(description);}@Override public void onCreateFailure(String error){offer.completeExceptionally(new IOException(error));}},new MediaConstraints());
  SessionDescription local=offer.get(12,TimeUnit.SECONDS);setDescription(local,true);ice.await(5,TimeUnit.SECONDS);
  if(stopping)throw new IOException("Cancelled");local=peer.getLocalDescription();if(local==null||tx.getMid()==null)throw new IOException("Missing media offer");
  JSONObject description=new JSONObject().put("type","offer").put("sdp",local.description);JSONArray tracks=new JSONArray().put(new JSONObject().put("location","local").put("mid",tx.getMid()).put("trackName","video"));
  JSONObject answer=media(new JSONObject().put("action","publish").put("token",mediaToken).put("description",description).put("tracks",tracks)).getJSONObject("sessionDescription");
  setDescription(new SessionDescription(SessionDescription.Type.ANSWER,answer.getString("sdp")),false);
 }
 private void setDescription(SessionDescription s,boolean local)throws Exception{
  CompletableFuture<Void> done=new CompletableFuture<>();SdpObserver observer=new SdpAdapter(){@Override public void onSetSuccess(){done.complete(null);}@Override public void onSetFailure(String error){done.completeExceptionally(new IOException(error));}};
  if(local)peer.setLocalDescription(observer,s);else peer.setRemoteDescription(observer,s);done.get(12,TimeUnit.SECONDS);
 }
 private void watchMembership()throws Exception{
  int errors=0;boolean connected=false;long startedAt=System.currentTimeMillis();
  while(!stopping){Thread.sleep(5000);if(stopping)return;try{if(!sourceId.equals(registeredSource())){handler.post(()->stopSelf());return;}errors=0;}catch(Exception e){if(++errors>=3)throw e;}connected=peer.iceConnectionState()==PeerConnection.IceConnectionState.CONNECTED||peer.iceConnectionState()==PeerConnection.IceConnectionState.COMPLETED;if(!connected&&System.currentTimeMillis()-startedAt>45000)throw new IOException("Connection timed out");if(connected)startedAt=System.currentTimeMillis();}
 }
 private static class SdpAdapter implements SdpObserver {
  public void onCreateSuccess(SessionDescription description){}
  public void onSetSuccess(){}
  public void onCreateFailure(String error){}
  public void onSetFailure(String error){}
 }
 @Override public void onDestroy(){
  stopping=true;worker.shutdownNow();
  // Release capture and encoder after the negotiation worker exits.
  new Thread(()->{try{worker.awaitTermination(15,TimeUnit.SECONDS);}catch(InterruptedException ignored){}
   try{if(capturer!=null){capturer.stopCapture();capturer.dispose();}}catch(Exception ignored){}
   try{if(peer!=null){peer.close();peer.dispose();}}catch(Exception ignored){}
   try{if(videoTrack!=null)videoTrack.dispose();if(videoSource!=null)videoSource.dispose();if(texture!=null)texture.dispose();if(factory!=null)factory.dispose();if(egl!=null)egl.release();}catch(Exception ignored){}
   try{if(mediaToken!=null)media(new JSONObject().put("action","disconnect").put("token",mediaToken));}catch(Exception ignored){}
   if(status.equals("Connecting")||status.equals("Broadcasting"))status="Idle";
  },"XX-capture-cleanup").start();stopForeground(STOP_FOREGROUND_REMOVE);super.onDestroy();
 }
}
