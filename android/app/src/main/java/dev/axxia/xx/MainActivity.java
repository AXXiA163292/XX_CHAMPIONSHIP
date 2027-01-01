package dev.axxia.xx;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
public class MainActivity extends Activity {
 private WebView web, authWeb;
 private android.widget.FrameLayout root;
 private NativeMusic nativeMusic;
 private ValueCallback<Uri[]> fileCallback;
 private static final int PICK_FILE=418, SAVE_ARCHIVE=421;
 private java.io.OutputStream archiveOutput;
 private boolean archiveRequested;
 private synchronized void closeArchive(){if(archiveOutput!=null){try{archiveOutput.close();}catch(Exception ignored){}archiveOutput=null;}}
 private boolean trustedLivePage(){try{Uri u=Uri.parse(web.getUrl());return "https".equals(u.getScheme())&&"xx.axxia163292.workers.dev".equals(u.getHost())&&"/live".equals(u.getPath());}catch(Exception e){return false;}}
 private boolean trustedPage(){try{Uri u=Uri.parse(web.getUrl());return "https".equals(u.getScheme())&&"xx.axxia163292.workers.dev".equals(u.getHost());}catch(Exception e){return false;}}
 private boolean notificationsAllowed(){return (android.os.Build.VERSION.SDK_INT<33||checkSelfPermission("android.permission.POST_NOTIFICATIONS")==android.content.pm.PackageManager.PERMISSION_GRANTED)&&getSystemService(android.app.NotificationManager.class).areNotificationsEnabled();}
 private void notifyPermissionChanged(){if(web!=null)web.evaluateJavascript("window.dispatchEvent(new Event('xx-notification-permission'))",null);}
 @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] results){super.onRequestPermissionsResult(request,permissions,results);if(request==422)notifyPermissionChanged();}
 private static final String HOME="https://xx.axxia163292.workers.dev";
 private volatile boolean mediaPageTrusted;
 private java.io.OutputStream mediaOutput;
 private Uri mediaPendingUri;
 private java.io.File mediaPendingFile;
 private long mediaBytes;
 private synchronized boolean endMediaBlob(boolean success){
  if(mediaOutput==null&&mediaPendingUri==null&&mediaPendingFile==null)return false;
  try{if(mediaOutput!=null)mediaOutput.close();}catch(Exception e){success=false;}
  try{
   if(mediaPendingUri!=null){
    if(success){android.content.ContentValues values=new android.content.ContentValues();values.put(android.provider.MediaStore.Downloads.IS_PENDING,0);getContentResolver().update(mediaPendingUri,values,null,null);}
    else getContentResolver().delete(mediaPendingUri,null,null);
   }else if(mediaPendingFile!=null&&!success)mediaPendingFile.delete();
  }catch(Exception e){success=false;}
  mediaOutput=null;mediaPendingUri=null;mediaPendingFile=null;mediaBytes=0;
  return success;
 }
 private synchronized boolean startMediaBlob(String name,String mime){
  if(!mediaPageTrusted||mediaOutput!=null||name==null||mime==null||!mime.matches("(image|audio|video)/[a-zA-Z0-9.+-]+"))return false;
  name=name.replaceAll("[^\\p{L}\\p{N}._ -]","_").replaceAll("^\\.+","");
  if(name.isEmpty()||name.length()>180)return false;
  try{
   if(android.os.Build.VERSION.SDK_INT>=29){
    android.content.ContentValues values=new android.content.ContentValues();
    values.put(android.provider.MediaStore.Downloads.DISPLAY_NAME,name);values.put(android.provider.MediaStore.Downloads.MIME_TYPE,mime);values.put(android.provider.MediaStore.Downloads.RELATIVE_PATH,android.os.Environment.DIRECTORY_DOWNLOADS);values.put(android.provider.MediaStore.Downloads.IS_PENDING,1);
    mediaPendingUri=getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI,values);
    if(mediaPendingUri==null)return false;
    mediaOutput=getContentResolver().openOutputStream(mediaPendingUri,"w");
   }else{
    java.io.File dir=getExternalFilesDir(android.os.Environment.DIRECTORY_DOWNLOADS);if(dir==null)return false;
    mediaPendingFile=new java.io.File(dir,name);if(mediaPendingFile.exists())mediaPendingFile=new java.io.File(dir,System.currentTimeMillis()+"-"+name);
    mediaOutput=new java.io.FileOutputStream(mediaPendingFile);
   }
   if(mediaOutput==null){endMediaBlob(false);return false;}
   mediaBytes=0;return true;
  }catch(Exception e){endMediaBlob(false);return false;}
 }
 private synchronized boolean appendMediaBlob(String base64){
  if(!mediaPageTrusted||mediaOutput==null||base64==null||base64.length()>400000)return false;
  try{byte[] bytes=android.util.Base64.decode(base64,android.util.Base64.DEFAULT);mediaBytes+=bytes.length;if(mediaBytes>512L*1024*1024){endMediaBlob(false);return false;}mediaOutput.write(bytes);return true;}
  catch(Exception e){endMediaBlob(false);return false;}
 }
 private boolean enqueueDownload(String value,String suggested,String mime,String disposition,String agent){
  if(!trustedPage()||value==null||value.length()>8192)return false;
  try{
   Uri uri=Uri.parse(value);
   if(!"https".equals(uri.getScheme())||uri.getHost()==null||uri.getUserInfo()!=null)return false;
   String guessed=URLUtil.guessFileName(value,disposition,mime),name=suggested==null||suggested.isEmpty()?guessed:suggested;
   name=name.replaceAll("[^\\p{L}\\p{N}._ -]","_").replaceAll("^\\.+","");
   if(name.isEmpty())name="XX-media";
   if(!name.matches(".*\\.[a-zA-Z0-9]{2,6}$")&&guessed.matches(".*\\.[a-zA-Z0-9]{2,6}$"))name+=guessed.substring(guessed.lastIndexOf('.'));
   if(name.length()>160)name=name.substring(0,130)+"-"+guessed.substring(Math.max(0,guessed.length()-24));
   android.app.DownloadManager.Request request=new android.app.DownloadManager.Request(uri);
   request.setTitle(name).setNotificationVisibility(android.app.DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
   if(mime!=null&&!mime.isEmpty())request.setMimeType(mime);
   if(agent!=null&&!agent.isEmpty())request.addRequestHeader("User-Agent",agent);
   // Never forward the site's login cookie to outside hosts.
   if("xx.axxia163292.workers.dev".equals(uri.getHost())){
    String cookie=CookieManager.getInstance().getCookie(value);if(cookie!=null&&!cookie.isEmpty())request.addRequestHeader("Cookie",cookie);
   }
   String destination=name;java.io.File directory=android.os.Build.VERSION.SDK_INT>=29?android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOWNLOADS):getExternalFilesDir(android.os.Environment.DIRECTORY_DOWNLOADS);if(directory!=null&&new java.io.File(directory,destination).exists())destination=System.currentTimeMillis()+"-"+name;
   if(android.os.Build.VERSION.SDK_INT>=29)request.setDestinationInExternalPublicDir(android.os.Environment.DIRECTORY_DOWNLOADS,destination);
   else request.setDestinationInExternalFilesDir(this,android.os.Environment.DIRECTORY_DOWNLOADS,destination);
   getSystemService(android.app.DownloadManager.class).enqueue(request);
   return true;
  }catch(Exception e){android.util.Log.w("XX","Media download failed",e);return false;}
 }

 @Override public void onCreate(Bundle state){
  super.onCreate(state); web=new WebView(this);
  // Retire the earlier usage-stats job on upgrade. Replay uploads go straight to XX!.
  if(getSharedPreferences("sonolus-sync",MODE_PRIVATE).contains("owner")){
   getSystemService(android.app.job.JobScheduler.class).cancel(393921);
   getSharedPreferences("sonolus-sync",MODE_PRIVATE).edit().clear().apply();
  }
  getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_FULLSCREEN);
  getWindow().getDecorView().setSystemUiVisibility(0);
  root=new android.widget.FrameLayout(this);
  applyBarColor(0xffa34e79);
  root.addView(web,new android.widget.FrameLayout.LayoutParams(-1,-1));
  if(android.os.Build.VERSION.SDK_INT>=35){
   root.setOnApplyWindowInsetsListener((v,insets)->{
    android.graphics.Insets bars=insets.getInsets(android.view.WindowInsets.Type.systemBars()|android.view.WindowInsets.Type.displayCutout());
    v.setPadding(bars.left,bars.top,bars.right,bars.bottom);return insets;
   });
  }
  setContentView(root);root.requestApplyInsets();
  web.getSettings().setJavaScriptEnabled(true); web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setMediaPlaybackRequiresUserGesture(false);
  web.getSettings().setAllowFileAccess(false); web.getSettings().setAllowContentAccess(true);
  nativeMusic=new NativeMusic(this);
  web.addJavascriptInterface(nativeMusic,"XXNativeMusic");web.addJavascriptInterface(new Object(){
   @JavascriptInterface public void broadcast(boolean active){runOnUiThread(()->setBroadcast(active));}
   @JavascriptInterface public void enter(){runOnUiThread(()->enterLivePip());}},"XXNativeLivePip");
  web.addJavascriptInterface(new Object(){
   @JavascriptInterface public void begin(String name,String mime){runOnUiThread(()->{
    if(!trustedLivePage()||archiveRequested||name==null||!name.matches("[a-zA-Z0-9._-]{1,180}")||!(name.endsWith(".webm")||name.endsWith(".mp4")))return;
    closeArchive();archiveRequested=true;Intent save=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(name.endsWith(".mp4")?"video/mp4":"video/webm").putExtra(Intent.EXTRA_TITLE,name);
    try{startActivityForResult(save,SAVE_ARCHIVE);}catch(Exception e){archiveRequested=false;web.evaluateJavascript("window.dispatchEvent(new Event('xx-archive-cancelled'))",null);}
   });}
   @JavascriptInterface public boolean write(String chunk){synchronized(MainActivity.this){if(archiveOutput==null||chunk==null||chunk.length()>400000)return false;try{archiveOutput.write(android.util.Base64.decode(chunk,android.util.Base64.DEFAULT));return true;}catch(Exception e){closeArchive();return false;}}}
   @JavascriptInterface public void finish(){closeArchive();}
  },"XXNativeArchive");
  web.addJavascriptInterface(new Object(){@JavascriptInterface public void setColor(String color){try{int value=android.graphics.Color.parseColor(color);runOnUiThread(()->applyBarColor(value));}catch(Exception ignored){}}},"XXNativeBars");
  web.addJavascriptInterface(new Object(){
   @JavascriptInterface public boolean allowed(){return notificationsAllowed();}
   @JavascriptInterface public void request(){runOnUiThread(()->{if(!trustedPage())return;if(android.os.Build.VERSION.SDK_INT>=33&&!notificationsAllowed())requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},422);else notifyPermissionChanged();});}
   @JavascriptInterface public void show(String title,String body){runOnUiThread(()->{if(!trustedPage()||!notificationsAllowed())return;android.app.NotificationManager manager=getSystemService(android.app.NotificationManager.class);if(android.os.Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(new android.app.NotificationChannel("xx_updates","XX! updates",android.app.NotificationManager.IMPORTANCE_DEFAULT));android.app.Notification.Builder builder=android.os.Build.VERSION.SDK_INT>=26?new android.app.Notification.Builder(MainActivity.this,"xx_updates"):new android.app.Notification.Builder(MainActivity.this);android.app.PendingIntent open=android.app.PendingIntent.getActivity(MainActivity.this,0,new Intent(MainActivity.this,MainActivity.class),android.app.PendingIntent.FLAG_IMMUTABLE|android.app.PendingIntent.FLAG_UPDATE_CURRENT);manager.notify(901,builder.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(title).setContentText(body).setStyle(new android.app.Notification.BigTextStyle().bigText(body)).setContentIntent(open).setAutoCancel(true).build());});}
  },"XXNativeNotifications");
  web.addJavascriptInterface(new Object(){
   @JavascriptInterface public boolean beginBlob(String name,String mime){return startMediaBlob(name,mime);}
   @JavascriptInterface public boolean writeBlob(String chunk){return appendMediaBlob(chunk);}
   @JavascriptInterface public boolean finishBlob(boolean success){return endMediaBlob(success&&mediaPageTrusted);}
   @JavascriptInterface public boolean download(String url,String name,String mime){
    if(!mediaPageTrusted||url==null||url.length()>8192)return false;
    runOnUiThread(()->{if(web!=null&&!enqueueDownload(url,name,mime,null,web.getSettings().getUserAgentString()))android.widget.Toast.makeText(MainActivity.this,"Download unavailable",android.widget.Toast.LENGTH_SHORT).show();});
    return true;
   }
   @JavascriptInterface public boolean copyImage(String base64){
    if(!mediaPageTrusted||base64==null||base64.length()>24000000||android.os.Build.VERSION.SDK_INT<29)return false;
    android.net.Uri uri=null;
    try{
     byte[] bytes=android.util.Base64.decode(base64,android.util.Base64.DEFAULT);
     if(bytes.length<8||bytes[0]!=(byte)137||bytes[1]!=80||bytes[2]!=78||bytes[3]!=71)return false;
     android.content.ContentValues values=new android.content.ContentValues();
     values.put(android.provider.MediaStore.Images.Media.DISPLAY_NAME,"XX-announcement-"+System.currentTimeMillis()+".png");
     values.put(android.provider.MediaStore.Images.Media.MIME_TYPE,"image/png");
     values.put(android.provider.MediaStore.Images.Media.RELATIVE_PATH,android.os.Environment.DIRECTORY_PICTURES+"/XX!");
     values.put(android.provider.MediaStore.Images.Media.IS_PENDING,1);
     uri=getContentResolver().insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI,values);
     if(uri==null)return false;
     try(java.io.OutputStream out=getContentResolver().openOutputStream(uri)){if(out==null)throw new java.io.IOException();out.write(bytes);}
     values.clear();values.put(android.provider.MediaStore.Images.Media.IS_PENDING,0);getContentResolver().update(uri,values,null,null);
     final android.net.Uri image=uri;
     java.util.concurrent.FutureTask<Boolean> task=new java.util.concurrent.FutureTask<>(()->{
      if(!trustedPage()||isFinishing()||isDestroyed())return false;
      android.content.ClipboardManager manager=getSystemService(android.content.ClipboardManager.class);
      if(manager==null)return false;
      android.content.ClipData clip=new android.content.ClipData("XX! announcement",new String[]{"image/png"},new android.content.ClipData.Item(image));
      manager.setPrimaryClip(clip);return true;
     });
     runOnUiThread(task);
     try{return task.get(10,java.util.concurrent.TimeUnit.SECONDS);}catch(Exception e){task.cancel(false);throw e;}
    }catch(Exception e){android.util.Log.e("XXClipboard","Image clipboard failed",e);return false;}
   }
   @JavascriptInterface public String readClipboard(){
    if(!mediaPageTrusted)return null;
    java.util.concurrent.FutureTask<String> task=new java.util.concurrent.FutureTask<>(()->{
     if(!trustedPage()||!hasWindowFocus())return null;
     android.content.ClipboardManager manager=getSystemService(android.content.ClipboardManager.class);
     android.content.ClipData clip=manager.getPrimaryClip();
     if(clip==null||clip.getItemCount()==0)return "";
     CharSequence value=clip.getItemAt(0).getText();
     return value==null?"":value.subSequence(0,Math.min(value.length(),8192)).toString();
    });
    runOnUiThread(task);
    try{return task.get(2,java.util.concurrent.TimeUnit.SECONDS);}catch(Exception e){task.cancel(false);return null;}
   }
   @JavascriptInterface public boolean copy(String text){
    if(!mediaPageTrusted||text==null||text.length()>8192)return false;
    runOnUiThread(()->{if(trustedPage())getSystemService(android.content.ClipboardManager.class).setPrimaryClip(android.content.ClipData.newPlainText("XX! link",text));});
    return true;
   }
  },"XXNativeMedia");
  web.setDownloadListener((url,agent,disposition,mime,length)->{
   if(!enqueueDownload(url,null,mime,disposition,agent))android.widget.Toast.makeText(this,"Download unavailable",android.widget.Toast.LENGTH_SHORT).show();
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
    // A second picker must not replace the callback for an activity already open.
    if(fileCallback!=null){callback.onReceiveValue(null);return true;}
    fileCallback=callback;
    String mime="*/*";
    String[] types=params.getAcceptTypes();
    if(types!=null&&types.length==1&&types[0]!=null&&types[0].startsWith("image/"))mime=types[0];
    boolean multiple=params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE;
    Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION).putExtra(Intent.EXTRA_ALLOW_MULTIPLE,multiple);
    try{startActivityForResult(intent,PICK_FILE);}catch(android.content.ActivityNotFoundException e){
     // Some Android devices ship only a GET_CONTENT provider.
     try{startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION).putExtra(Intent.EXTRA_ALLOW_MULTIPLE,multiple),PICK_FILE);}
     catch(Exception ignored){fileCallback=null;callback.onReceiveValue(null);}
    }catch(Exception e){fileCallback=null;callback.onReceiveValue(null);}
    return true;
   }
  });
  web.setWebViewClient(new RecoveringClient(){
   @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){Uri uri=Uri.parse(url);mediaPageTrusted="https".equals(uri.getScheme())&&"xx.axxia163292.workers.dev".equals(uri.getHost());if(!mediaPageTrusted)endMediaBlob(false);setBroadcast(false);}
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    Uri u=r.getUrl(); if("https".equals(u.getScheme())&&"xx.axxia163292.workers.dev".equals(u.getHost())){if(r.isForMainFrame()&&"/auth/discord/login".equals(u.getPath())){openDiscordLogin(u.toString());return true;}return false;}
    if(r.isForMainFrame()&&("https".equals(u.getScheme())||"sonolus".equals(u.getScheme()))){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}}
    return true;
   }
  });
  Bundle history=state==null?null:state.getBundle("browser");
  if(history==null||web.restoreState(history)==null)web.loadUrl(HOME);else mediaPageTrusted=trustedPage();
  receiveSharedPhotos(getIntent());
 }
 @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);receiveSharedPhotos(intent);}
 private void receiveSharedPhotos(Intent intent){
  if(intent==null||(!Intent.ACTION_SEND.equals(intent.getAction())&&!Intent.ACTION_SEND_MULTIPLE.equals(intent.getAction())))return;
  java.util.ArrayList<Uri> uris=new java.util.ArrayList<>();
  if(Intent.ACTION_SEND_MULTIPLE.equals(intent.getAction())){java.util.ArrayList<Uri> shared=intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);if(shared!=null)uris.addAll(shared);}else{Uri uri=intent.getParcelableExtra(Intent.EXTRA_STREAM);if(uri!=null)uris.add(uri);}
  if(uris.isEmpty())return;
  authorizeSharedPhotos(uris,0);
 }
 private void authorizeSharedPhotos(java.util.ArrayList<Uri> uris,int attempt){
  if(attempt>=120||web==null||isFinishing()||isDestroyed())return;
  if(!trustedPage()){web.postDelayed(()->authorizeSharedPhotos(uris,attempt+1),500);return;}
  web.evaluateJavascript("typeof window.xxPhotoShareLimit==='function'?window.xxPhotoShareLimit():0",result->{
   if(web==null||isDestroyed())return;
   if("0".equals(result)||"null".equals(result)){web.postDelayed(()->authorizeSharedPhotos(uris,attempt+1),500);return;}
   long limit="524288000".equals(result)?524288000L:33554432L;
   new Thread(()->{try{
    long total=0;for(Uri uri:uris){if(!"content".equals(uri.getScheme()))continue;String mime=getContentResolver().getType(uri);if(mime==null||!mime.startsWith("image/"))continue;
     try(java.io.InputStream in=getContentResolver().openInputStream(uri)){if(in==null)continue;byte[] buffer=new byte[65536];int n;while((n=in.read(buffer))!=-1){total+=n;if(total>limit)throw new java.io.IOException("Share limit exceeded");}}
    }
    for(Uri uri:uris){if(!"content".equals(uri.getScheme()))continue;String mime=getContentResolver().getType(uri);if(mime==null||!mime.startsWith("image/"))continue;
     sendPhotoScript("window.xxPhotoShareBegin("+org.json.JSONObject.quote(mime)+")");
     try(java.io.InputStream in=getContentResolver().openInputStream(uri)){if(in==null)continue;byte[] buffer=new byte[65536];int n;while((n=in.read(buffer))!=-1){String chunk=android.util.Base64.encodeToString(buffer,0,n,android.util.Base64.NO_WRAP);sendPhotoScript("window.xxPhotoShareChunk("+org.json.JSONObject.quote(chunk)+")");}}
     sendPhotoScript("window.xxPhotoShareEnd()");
    }
   }catch(Exception e){runOnUiThread(()->android.widget.Toast.makeText(this,"Photo share failed or exceeded account limit",android.widget.Toast.LENGTH_LONG).show());}}).start();
  });
 }
 private void sendPhotoScript(String script)throws Exception{
  java.util.concurrent.CountDownLatch latch=new java.util.concurrent.CountDownLatch(1);java.util.concurrent.atomic.AtomicBoolean ok=new java.util.concurrent.atomic.AtomicBoolean(false);
  runOnUiThread(()->{if(!trustedPage()){latch.countDown();return;}web.evaluateJavascript(script,result->{ok.set("true".equals(result));latch.countDown();});});
  if(!latch.await(30,java.util.concurrent.TimeUnit.SECONDS)||!ok.get())throw new java.io.IOException("Photo transfer interrupted");
 }
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==SAVE_ARCHIVE){archiveRequested=false;if(web==null)return;boolean ok=false;if(result==RESULT_OK&&data!=null&&data.getData()!=null&&trustedLivePage()){try{synchronized(this){archiveOutput=getContentResolver().openOutputStream(data.getData(),"w");ok=archiveOutput!=null;}}catch(Exception ignored){}}web.evaluateJavascript("window.dispatchEvent(new Event('"+(ok?"xx-archive-ready":"xx-archive-cancelled")+"'))",null);return;}
  if(request!=PICK_FILE||fileCallback==null)return;
  ValueCallback<Uri[]> callback=fileCallback;fileCallback=null;
  java.util.LinkedHashSet<Uri> selected=new java.util.LinkedHashSet<>();
  if(result==RESULT_OK&&data!=null){
   android.content.ClipData clips=data.getClipData();
   if(clips!=null)for(int i=0;i<clips.getItemCount();i++){Uri uri=clips.getItemAt(i).getUri();if(uri!=null&&"content".equals(uri.getScheme()))selected.add(uri);}
   Uri uri=data.getData();if(uri!=null&&"content".equals(uri.getScheme()))selected.add(uri);
  }
  callback.onReceiveValue(selected.isEmpty()?null:selected.toArray(new Uri[0]));
 }
 private void applyBarColor(int color){
  root.setBackgroundColor(color);
  getWindow().setStatusBarColor(color);
  getWindow().setNavigationBarColor(color);
  if(android.os.Build.VERSION.SDK_INT>=29){getWindow().setNavigationBarContrastEnforced(false);getWindow().setStatusBarContrastEnforced(false);}
  getWindow().getDecorView().setSystemUiVisibility(0);
 }
 private static long lastRendererRestart;
 private class RecoveringClient extends WebViewClient {
  @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
   android.util.Log.w("XX","WebView renderer lost, crashed="+detail.didCrash());
   if(view==authWeb){
    authWeb=null;
    root.removeView(view);
    view.destroy();
    if(web!=null)android.widget.Toast.makeText(MainActivity.this,"Sign-in closed. Please try again.",android.widget.Toast.LENGTH_SHORT).show();
    return true;
   }
   if(view!=web)return true;
   web=null;
   mediaPageTrusted=false;
   fileCallback=null;
   if(nativeMusic!=null){nativeMusic.close();nativeMusic=null;}
   root.removeView(view);
   view.destroy();
   setBroadcast(false);
   closeArchive();
   endMediaBlob(false);
   if(isDestroyed()||isFinishing())return true;
   // Do not load a repeatedly crashing page in a restart loop.
   long now=android.os.SystemClock.elapsedRealtime();
   if(lastRendererRestart==0||now-lastRendererRestart>30000){
    lastRendererRestart=now;
    root.post(()->{if(!isFinishing()&&!isDestroyed())recreate();});
   }else{
    android.widget.Button retry=new android.widget.Button(MainActivity.this);
    retry.setText("Reopen XX!");
    retry.setOnClickListener(v->recreate());
    root.addView(retry,new android.widget.FrameLayout.LayoutParams(-2,-2,android.view.Gravity.CENTER));
   }
   return true;
  }
 }
 private void openDiscordLogin(String url){
  if(web==null||authWeb!=null)return;
  authWeb=new WebView(this);
  authWeb.getSettings().setJavaScriptEnabled(true);
  authWeb.getSettings().setDomStorageEnabled(true);
  authWeb.getSettings().setAllowFileAccess(false);
  authWeb.getSettings().setAllowContentAccess(false);
  authWeb.setWebChromeClient(new WebChromeClient());
  authWeb.setWebViewClient(new RecoveringClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();String host=u.getHost();
    if(!"https".equals(u.getScheme()))return true;
    if("xx.axxia163292.workers.dev".equals(host)){
     if(r.isForMainFrame()&&!u.getPath().startsWith("/auth/discord/")){
      CookieManager.getInstance().flush();
      closeDiscordLogin();if(web!=null)web.loadUrl(u.toString());return true;
     }
     return false;
    }
    return !("discord.com".equals(host)||"discordapp.com".equals(host)||"hcaptcha.com".equals(host)||(host!=null&&host.endsWith(".hcaptcha.com")));
   }
  });
  root.addView(authWeb,new android.widget.FrameLayout.LayoutParams(-1,-1));
  authWeb.loadUrl(url);
 }
 private void closeDiscordLogin(){
  if(authWeb==null)return;
  WebView old=authWeb;authWeb=null;root.removeView(old);old.stopLoading();old.destroy();
 }
 private final java.util.concurrent.ExecutorService iconExecutor=java.util.concurrent.Executors.newSingleThreadExecutor();
 private boolean broadcasting;
 private void setBroadcast(boolean active){
  if(active==broadcasting)return;
  Intent service=new Intent(this,StudioService.class);
  if(active){
   if(!trustedLivePage()||isFinishing()||isDestroyed())return;
   Uri u=Uri.parse(web.getUrl());
   if(!"1".equals(u.getQueryParameter("studio"))||u.getQueryParameter("id")==null)return;
   try{
    if(android.os.Build.VERSION.SDK_INT>=26)startForegroundService(service);
    else startService(service);
   }catch(RuntimeException error){android.util.Log.w("XX","Studio service unavailable",error);}
  }else stopService(service);
  broadcasting=active;
  if(web!=null)web.setKeepScreenOn(active);
  if(android.os.Build.VERSION.SDK_INT>=31&&getPackageManager().hasSystemFeature(android.content.pm.PackageManager.FEATURE_PICTURE_IN_PICTURE)){
   try{setPictureInPictureParams(new android.app.PictureInPictureParams.Builder()
    .setAspectRatio(new android.util.Rational(16,9)).setAutoEnterEnabled(active).build());}
   catch(IllegalStateException|IllegalArgumentException e){android.util.Log.w("XX","Picture-in-picture unavailable",e);}
  }
 }
 private boolean watchingLive(){if(web==null||!trustedPage())return false;try{Uri u=Uri.parse(web.getUrl());return "/live".equals(u.getPath())&&"1".equals(u.getQueryParameter("watch"))&&u.getQueryParameter("id")!=null;}catch(Exception e){return false;}}
 private void enterLivePip(){if(android.os.Build.VERSION.SDK_INT>=26&&(broadcasting||watchingLive())&&!isInPictureInPictureMode()){try{enterPictureInPictureMode(new android.app.PictureInPictureParams.Builder().setAspectRatio(new android.util.Rational(16,9)).build());}catch(Exception ignored){}}}
 @Override protected void onUserLeaveHint(){super.onUserLeaveHint();enterLivePip();}
 @Override public void onPictureInPictureModeChanged(boolean active,android.content.res.Configuration config){super.onPictureInPictureModeChanged(active,config);if(web!=null)web.evaluateJavascript("document.body.classList.toggle('live-pip',"+active+")",null);}
 @Override protected void onResume(){super.onResume();if(web!=null&&trustedPage())web.evaluateJavascript("window.dispatchEvent(new Event('xx-replay-return'))",null);iconExecutor.execute(()->{
  try{
   java.net.HttpURLConnection c=(java.net.HttpURLConnection)new java.net.URL(HOME+"/api/championship").openConnection();
   c.setConnectTimeout(10000);c.setReadTimeout(10000);
   String body;try(java.io.InputStream in=c.getInputStream();java.util.Scanner scanner=new java.util.Scanner(in,"UTF-8")){body=scanner.useDelimiter("\\A").next();}finally{c.disconnect();}
   org.json.JSONArray editions=new org.json.JSONObject(body).getJSONArray("editions");
   String selected=null;long latest=Long.MIN_VALUE,now=System.currentTimeMillis();
   for(int i=0;i<editions.length();i++){
    org.json.JSONObject e=editions.getJSONObject(i),periods=e.optJSONObject("periods");String code=e.optString("code");
    if(!code.matches("[WPSFU]27")||periods==null)continue;
    long start=Long.MAX_VALUE;
    java.util.Iterator<String> keys=periods.keys();
    while(keys.hasNext()){org.json.JSONObject p=periods.optJSONObject(keys.next());if(p==null)continue;try{start=Math.min(start,java.time.Instant.parse(p.optString("startsAt")).toEpochMilli());}catch(Exception ignored){}}
    if(start<=now&&start>latest){latest=start;selected=code;}
   }
   if(selected!=null){final String code=selected;runOnUiThread(()->{if(!isDestroyed()&&!isFinishing())switchIcon(code);});}
  }catch(Exception ignored){}
 });}
 private void switchIcon(String code){
  android.content.pm.PackageManager pm=getPackageManager();
  String[] codes={"W27","P27","S27","F27","U27"};
  android.content.ComponentName target=new android.content.ComponentName(this,getPackageName()+".Icon"+code);
  int state=pm.getComponentEnabledSetting(target);
  if(state==android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_ENABLED||(state==0&&code.equals("W27")))return;
  pm.setComponentEnabledSetting(target,android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_ENABLED,android.content.pm.PackageManager.DONT_KILL_APP);
  for(String other:codes)if(!other.equals(code))pm.setComponentEnabledSetting(new android.content.ComponentName(this,getPackageName()+".Icon"+other),android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED,android.content.pm.PackageManager.DONT_KILL_APP);
 }
 @Override protected void onDestroy(){mediaPageTrusted=false;endMediaBlob(false);setBroadcast(false);closeArchive();if(fileCallback!=null){fileCallback.onReceiveValue(null);fileCallback=null;}closeDiscordLogin();iconExecutor.shutdownNow();if(nativeMusic!=null)nativeMusic.close();
  if(web!=null){root.removeView(web);web.destroy();web=null;}
  super.onDestroy();}
 @Override protected void onSaveInstanceState(Bundle state){
  super.onSaveInstanceState(state);
  if(web==null)return;
  // A large browser history can exceed Android's activity-state transaction limit.
  Bundle history=new Bundle();
  android.os.Parcel parcel=android.os.Parcel.obtain();
  try{
   if(web.saveState(history)==null)return;
   parcel.writeBundle(history);
   if(parcel.dataSize()<=256*1024)state.putBundle("browser",history);
  }finally{parcel.recycle();}
 }
 @Override public void onBackPressed(){if(authWeb!=null){closeDiscordLogin();return;}if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
}
