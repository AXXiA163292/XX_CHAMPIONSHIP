package dev.axxia.xx;

import android.app.*;
import android.app.job.*;
import android.app.usage.*;
import android.content.*;
import android.net.Uri;
import android.os.Process;
import android.provider.Settings;
import android.webkit.CookieManager;
import java.io.*;
import java.net.*;
import java.util.concurrent.*;
import org.json.JSONObject;

/** Opt-in: use only Sonolus foreground transitions. Never transmit other apps' events. */
public final class SonolusSync extends JobService {
    private static final String HOME="https://xx.axxia163292.workers.dev";
    private static final String GAME="com.FosFenes.Sonolus";
    private static final int JOB=393921;
    private static final long DAY=86400000L;
    private static final ExecutorService queue=Executors.newSingleThreadExecutor();
    private Future<?> running;
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("sonolus-sync",MODE_PRIVATE);}
    private static boolean access(Context c){
        return c.getSystemService(AppOpsManager.class).checkOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS,Process.myUid(),c.getPackageName())==AppOpsManager.MODE_ALLOWED;
    }
    private static boolean schedule(Context c){
        JobScheduler jobs=c.getSystemService(JobScheduler.class);
        if(jobs.getPendingJob(JOB)!=null)return true;
        JobInfo job=new JobInfo.Builder(JOB,new ComponentName(c,SonolusSync.class))
            .setPeriodic(15*60000L).setPersisted(true)
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build();
        try{return jobs.schedule(job)==JobScheduler.RESULT_SUCCESS;}
        catch(RuntimeException unavailable){return false;}
    }
    private static void disable(Activity a){
        prefs(a).edit().clear().apply();
        a.getSystemService(JobScheduler.class).cancel(JOB);
    }
    static void settings(Activity a,String account){
        SharedPreferences p=prefs(a);
        boolean enabled=p.contains("owner");
        String state=enabled?p.getString("status","Waiting for Sonolus."):"Off";
        AlertDialog.Builder b=new AlertDialog.Builder(a).setTitle("Sonolus • B39 sync")
            .setMessage(state+"\n\nAndroid usage access lets XX! detect when you leave Sonolus. Only Sonolus activity times are used. XX! checks for your new Ranked Match results in the background and when you return. Offline and unsubmitted plays are unavailable.")
            .setNegativeButton("Close",null);
        if(enabled)b.setNeutralButton("Turn off",(d,w)->disable(a));
        if(!enabled||!access(a)||!account.equals(p.getString("owner",""))){
            b.setPositiveButton(!access(a)?"Usage access":enabled?"Switch account":"Enable",(d,w)->{
                if(!account.matches("[0-9]{1,24}")){toast(a,"Sign in to XX! first.");return;}
                if(!access(a)){
                    try{a.startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS,Uri.parse("package:"+a.getPackageName())));}
                    catch(ActivityNotFoundException ex){
                        try{a.startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS));}
                        catch(ActivityNotFoundException unavailable){toast(a,"Open Usage access in Android Settings.");return;}
                    }
                    toast(a,"Allow usage access, then return to enable sync.");return;
                }
                if(!schedule(a)){toast(a,"Android could not schedule sync.");return;}
                p.edit().clear().putString("owner",account).putLong("since",System.currentTimeMillis())
                    .putString("status","Waiting for Sonolus.").apply();
                toast(a,"B39 sync enabled.");
            });
        }
        b.show();
    }
    private static void toast(Activity a,String text){
        android.widget.Toast.makeText(a,text,android.widget.Toast.LENGTH_LONG).show();
    }
    static void resume(Context c){
        Context app=c.getApplicationContext();
        if(!prefs(app).contains("owner"))return;
        schedule(app);
        queue.execute(()->sync(app));
    }
    @Override public boolean onStartJob(JobParameters params){
        running=queue.submit(()->{try{sync(this);}finally{if(!Thread.currentThread().isInterrupted())jobFinished(params,false);}});
        return true;
    }
    @Override public boolean onStopJob(JobParameters params){
        if(running!=null)running.cancel(true);
        return true;
    }
    private static long[] session(Context c,long since,long now){
        UsageEvents events=c.getSystemService(UsageStatsManager.class).queryEvents(since,now);
        if(events==null)return null;
        UsageEvents.Event e=new UsageEvents.Event();
        long start=0,exit=0;
        while(events.hasNextEvent()){
            events.getNextEvent(e);
            if(!GAME.equals(e.getPackageName()))continue;
            // These event values are also ACTIVITY_RESUMED / PAUSED on API 29+.
            if(e.getEventType()==UsageEvents.Event.MOVE_TO_FOREGROUND){
                if(exit>0&&e.getTimeStamp()-exit>3000)break;
                if(start==0)start=e.getTimeStamp();
                exit=0;
            }
            if(start!=0&&e.getEventType()==UsageEvents.Event.MOVE_TO_BACKGROUND)exit=e.getTimeStamp();
        }
        return exit>start?new long[]{start,exit}:null;
    }
    private static void sync(Context c){
        // Drain a small backlog without monopolizing the job execution window.
        for(int i=0;i<5&&!Thread.currentThread().isInterrupted();i++){
            long before=prefs(c).getLong("since",0);
            syncOne(c);
            if(prefs(c).getLong("since",0)<=before)return;
        }
    }
    private static void syncOne(Context c){
        SharedPreferences p=prefs(c);
        String owner=p.getString("owner","");
        long checkpoint=p.getLong("since",0);
        if(owner.isEmpty()||checkpoint<=0)return;
        try{
            if(!access(c)){p.edit().putString("status","Usage access is disabled.").apply();return;}
            long now=System.currentTimeMillis();
            long[] times=session(c,Math.max(checkpoint+1,now-7*DAY),now);
            if(times==null)return;
            long since=Math.max(times[0]-1,now-7*DAY),until=times[1];
            String cookies=CookieManager.getInstance().getCookie(HOME);
            if(cookies==null||cookies.isEmpty())throw new IOException();
            int offset=0,changed=0;
            do{
                if(Thread.currentThread().isInterrupted()||p.getLong("since",0)!=checkpoint)return;
                String path="/api/user/scores?import=ranked-session&since="+since+"&until="+until+"&offset="+offset;
                HttpURLConnection con=(HttpURLConnection)new URL(HOME+path).openConnection();
                try{
                    con.setInstanceFollowRedirects(false);con.setConnectTimeout(10000);con.setReadTimeout(30000);
                    con.setRequestMethod("POST");con.setRequestProperty("Cookie",cookies);
                    con.setRequestProperty("Origin",HOME);con.setRequestProperty("X-XX-Sync-Handle",owner);
                    int code=con.getResponseCode();
                    if(code==401||code==403){
                        if(p.getLong("since",0)==checkpoint)p.edit().putString("status","Check your linked account, admin mode and Ranked Match registration.").apply();
                        return;
                    }
                    if(code!=200)throw new IOException();
                    JSONObject data;
                    try(BufferedReader in=new BufferedReader(new InputStreamReader(con.getInputStream(),"UTF-8"))){
                        data=new JSONObject(in.readLine());
                    }
                    changed+=data.getInt("added")+data.getInt("updated");
                    if(data.isNull("nextOffset"))break;
                    int next=data.getInt("nextOffset");
                    if(next<=offset)throw new IOException();
                    offset=next;
                }finally{con.disconnect();}
            }while(true);
            if(p.getLong("since",0)!=checkpoint||Thread.currentThread().isInterrupted())return;
            p.edit().putLong("since",until).putString("status","Last check: "+
                java.text.DateFormat.getDateTimeInstance().format(new java.util.Date())+" • "+changed+" scores saved").apply();
        }catch(Exception ex){
            if(p.getLong("since",0)==checkpoint)p.edit().putString("status","Sync pending. XX! will retry.").apply();
        }
    }
}
