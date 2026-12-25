#include <jni.h>
#define DISCORDPP_IMPLEMENTATION
#include <discordpp.h>
#include <memory>
#include <android/log.h>
static std::unique_ptr<discordpp::Client> client;
static std::string str(JNIEnv* e,jstring s){if(!s)return {};const char* p=e->GetStringUTFChars(s,nullptr);std::string v=p?p:"";if(p)e->ReleaseStringUTFChars(s,p);return v;}
extern "C" JNIEXPORT void JNICALL Java_dev_axxia_xx_DiscordPresence_init(JNIEnv*,jclass){if(!client){client=std::make_unique<discordpp::Client>();client->SetApplicationId(1456950637248905392ULL);}}
extern "C" JNIEXPORT void JNICALL Java_dev_axxia_xx_DiscordPresence_pump(JNIEnv*,jclass){if(client)discordpp::RunCallbacks();}
extern "C" JNIEXPORT void JNICALL Java_dev_axxia_xx_DiscordPresence_clear(JNIEnv*,jclass){if(client)client->ClearRichPresence();}
extern "C" JNIEXPORT void JNICALL Java_dev_axxia_xx_DiscordPresence_update(JNIEnv* e,jclass,jstring title,jstring vocalist,jstring cover,jlong start,jlong end){
if(!client)return;
discordpp::Activity a;a.SetType(discordpp::ActivityTypes::Listening);a.SetDetails(str(e,title));auto v=str(e,vocalist);if(!v.empty())a.SetState(v);
auto image=str(e,cover);if(!image.empty()){discordpp::ActivityAssets assets;assets.SetLargeImage(image);a.SetAssets(assets);}
if(end>start){discordpp::ActivityTimestamps t;t.SetStart(start);t.SetEnd(end);a.SetTimestamps(t);}
discordpp::ActivityButton b;b.SetLabel("View XX!");b.SetUrl("https://xx.axxia163292.workers.dev");a.AddButton(b);
client->UpdateRichPresence(a,[](discordpp::ClientResult r){__android_log_print(ANDROID_LOG_INFO,"XXPresence","Update successful: %d",r.Successful());});
}
