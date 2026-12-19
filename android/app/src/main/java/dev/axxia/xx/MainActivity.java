package dev.axxia.xx;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
public class MainActivity extends Activity {
 private WebView web;
 private NativeMusic nativeMusic;
 private static final String HOME="https://xx.axxia163292.workers.dev";
 @Override public void onCreate(Bundle state){
  super.onCreate(state); web=new WebView(this);
  getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_FULLSCREEN);
  getWindow().getDecorView().setSystemUiVisibility(0);
  android.widget.FrameLayout root=new android.widget.FrameLayout(this);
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
  web.getSettings().setAllowFileAccess(false); web.getSettings().setAllowContentAccess(false);
  nativeMusic=new NativeMusic(this,web);
  web.addJavascriptInterface(nativeMusic,"XXNativeMusic");
  web.setWebChromeClient(new WebChromeClient());
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    Uri u=r.getUrl(); if("https".equals(u.getScheme())&&"xx.axxia163292.workers.dev".equals(u.getHost()))return false;
    if(r.isForMainFrame()&&("https".equals(u.getScheme())||"sonolus".equals(u.getScheme()))){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}}
    return true;
   }
  });
  if(state==null||web.restoreState(state)==null)web.loadUrl(HOME);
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
 @Override protected void onDestroy(){iconExecutor.shutdownNow();if(nativeMusic!=null)nativeMusic.close();super.onDestroy();}
 @Override protected void onSaveInstanceState(Bundle state){web.saveState(state);super.onSaveInstanceState(state);}
 @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
}
