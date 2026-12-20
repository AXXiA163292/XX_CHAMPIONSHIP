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
 private static final int PICK_FILE=418, LIVE_PERMISSION=419, SAVE_ARCHIVE=421;
 private java.io.OutputStream archiveOutput;
 private boolean archiveRequested;
 private synchronized void closeArchive(){if(archiveOutput!=null){try{archiveOutput.close();}catch(Exception ignored){}archiveOutput=null;}}
 private PermissionRequest livePermission;
 private static final int SCREEN_CAPTURE=420;
 private boolean captureRequested=false;
 private String captureBroadcast,captureId;
 private boolean trustedLivePage(){try{Uri u=Uri.parse(web.getUrl());return "https".equals(u.getScheme())&&"xx.axxia163292.workers.dev".equals(u.getHost())&&"/live".equals(u.getPath());}catch(Exception e){return false;}}
 private boolean trustedCapture(PermissionRequest r){return HOME.equals(r.getOrigin().toString().replaceAll("/+$",""))&&web.getUrl()!=null&&web.getUrl().startsWith(HOME+"/live?");}
 private void grantLivePermission(){PermissionRequest r=livePermission;livePermission=null;if(r==null)return;if(!trustedCapture(r)){r.deny();return;}java.util.ArrayList<String> allowed=new java.util.ArrayList<>();for(String resource:r.getResources()){if(PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)&&checkSelfPermission(android.Manifest.permission.CAMERA)==android.content.pm.PackageManager.PERMISSION_GRANTED)allowed.add(resource);if(PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)&&checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==android.content.pm.PackageManager.PERMISSION_GRANTED)allowed.add(resource);}if(allowed.isEmpty())r.deny();else r.grant(allowed.toArray(new String[0]));}
 @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){super.onRequestPermissionsResult(code,permissions,results);if(code==LIVE_PERMISSION)grantLivePermission();}
 private static final String HOME="https://xx.axxia163292.workers.dev";
 @Override public void onCreate(Bundle state){
  super.onCreate(state); web=new WebView(this);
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
  nativeMusic=new NativeMusic(this,web);
  web.addJavascriptInterface(nativeMusic,"XXNativeMusic");
  web.addJavascriptInterface(new Object(){@JavascriptInterface public void requestCapture(String broadcast,String id){runOnUiThread(()->{if(!trustedLivePage()||captureRequested||broadcast==null||!broadcast.matches("[a-zA-Z0-9_-]{1,100}")||id==null||!id.matches("[a-zA-Z0-9_-]{1,80}"))return;captureBroadcast=broadcast;captureId=id;captureRequested=true;try{startActivityForResult(getSystemService(android.media.projection.MediaProjectionManager.class).createScreenCaptureIntent(),SCREEN_CAPTURE);}catch(Exception e){captureRequested=false;web.evaluateJavascript("window.dispatchEvent(new Event('xx-native-capture-cancelled'))",null);}});}@JavascriptInterface public String status(){return ScreenCaptureService.status();}@JavascriptInterface public void stopCapture(){runOnUiThread(()->{if(trustedLivePage())stopService(new Intent(MainActivity.this,ScreenCaptureService.class));});}},"XXNativeCapture");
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
  web.setWebChromeClient(new WebChromeClient(){
   @Override public void onPermissionRequest(PermissionRequest r){runOnUiThread(()->{if(!trustedCapture(r)||livePermission!=null){r.deny();return;}livePermission=r;java.util.ArrayList<String> missing=new java.util.ArrayList<>();for(String resource:r.getResources()){String permission=PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)?android.Manifest.permission.CAMERA:PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)?android.Manifest.permission.RECORD_AUDIO:null;if(permission!=null&&checkSelfPermission(permission)!=android.content.pm.PackageManager.PERMISSION_GRANTED)missing.add(permission);}if(missing.isEmpty())grantLivePermission();else requestPermissions(missing.toArray(new String[0]),LIVE_PERMISSION);});}
   @Override public void onPermissionRequestCanceled(PermissionRequest r){if(livePermission==r)livePermission=null;}
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
    // A second picker must not replace the callback for an activity already open.
    if(fileCallback!=null){callback.onReceiveValue(null);return true;}
    fileCallback=callback;
    String mime="*/*";
    String[] types=params.getAcceptTypes();
    if(types!=null&&types.length==1&&types[0]!=null&&types[0].startsWith("image/"))mime=types[0];
    Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    try{startActivityForResult(intent,PICK_FILE);}catch(android.content.ActivityNotFoundException e){
     // Some Android devices ship only a GET_CONTENT provider.
     try{startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION),PICK_FILE);}
     catch(Exception ignored){fileCallback=null;callback.onReceiveValue(null);}
    }catch(Exception e){fileCallback=null;callback.onReceiveValue(null);}
    return true;
   }
  });
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    Uri u=r.getUrl(); if("https".equals(u.getScheme())&&"xx.axxia163292.workers.dev".equals(u.getHost())){if(r.isForMainFrame()&&"/auth/discord/login".equals(u.getPath())){openDiscordLogin(u.toString());return true;}return false;}
    if(r.isForMainFrame()&&("https".equals(u.getScheme())||"sonolus".equals(u.getScheme()))){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}}
    return true;
   }
  });
  if(state==null||web.restoreState(state)==null)web.loadUrl(HOME);
 }
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==SAVE_ARCHIVE){archiveRequested=false;boolean ok=false;if(result==RESULT_OK&&data!=null&&data.getData()!=null&&trustedLivePage()){try{synchronized(this){archiveOutput=getContentResolver().openOutputStream(data.getData(),"w");ok=archiveOutput!=null;}}catch(Exception ignored){}}web.evaluateJavascript("window.dispatchEvent(new Event('"+(ok?"xx-archive-ready":"xx-archive-cancelled")+"'))",null);return;}
  if(request==SCREEN_CAPTURE){captureRequested=false;if(result==RESULT_OK&&data!=null&&trustedLivePage()){Intent service=new Intent(this,ScreenCaptureService.class).putExtra("projection",data).putExtra("broadcast",captureBroadcast).putExtra("capture",captureId).putExtra("cookie",CookieManager.getInstance().getCookie(HOME));startForegroundService(service);web.evaluateJavascript("window.dispatchEvent(new Event('xx-native-capture-authorized'))",null);}else web.evaluateJavascript("window.dispatchEvent(new Event('xx-native-capture-cancelled'))",null);return;}
  if(request!=PICK_FILE||fileCallback==null)return;
  ValueCallback<Uri[]> callback=fileCallback;fileCallback=null;
  Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
  if(uri==null&&result==RESULT_OK&&data!=null&&data.getClipData()!=null&&data.getClipData().getItemCount()>0)uri=data.getClipData().getItemAt(0).getUri();
  callback.onReceiveValue(uri!=null&&"content".equals(uri.getScheme())?new Uri[]{uri}:null);
 }
 private void applyBarColor(int color){
  root.setBackgroundColor(color);
  getWindow().setStatusBarColor(color);
  getWindow().setNavigationBarColor(color);
  if(android.os.Build.VERSION.SDK_INT>=29){getWindow().setNavigationBarContrastEnforced(false);getWindow().setStatusBarContrastEnforced(false);}
  getWindow().getDecorView().setSystemUiVisibility(0);
 }
 private void openDiscordLogin(String url){
  if(authWeb!=null)return;
  authWeb=new WebView(this);
  authWeb.getSettings().setJavaScriptEnabled(true);
  authWeb.getSettings().setDomStorageEnabled(true);
  authWeb.getSettings().setAllowFileAccess(false);
  authWeb.getSettings().setAllowContentAccess(false);
  authWeb.setWebChromeClient(new WebChromeClient());
  authWeb.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();String host=u.getHost();
    if(!"https".equals(u.getScheme()))return true;
    if("xx.axxia163292.workers.dev".equals(host)){
     if(r.isForMainFrame()&&!u.getPath().startsWith("/auth/discord/")){
      CookieManager.getInstance().flush();
      closeDiscordLogin();web.loadUrl(u.toString());return true;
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
 @Override protected void onResume(){super.onResume();iconExecutor.execute(()->{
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
   if(selected!=null){final String code=selected;runOnUiThread(()->switchIcon(code));}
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
 @Override protected void onDestroy(){closeArchive();if(livePermission!=null){livePermission.deny();livePermission=null;}if(fileCallback!=null){fileCallback.onReceiveValue(null);fileCallback=null;}closeDiscordLogin();iconExecutor.shutdownNow();if(nativeMusic!=null)nativeMusic.close();super.onDestroy();}
 @Override protected void onSaveInstanceState(Bundle state){web.saveState(state);super.onSaveInstanceState(state);}
 @Override public void onBackPressed(){if(authWeb!=null){closeDiscordLogin();return;}if(web.canGoBack())web.goBack();else super.onBackPressed();}
}
