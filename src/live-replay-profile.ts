import type {ReplayFiles} from './songs.ts'

// Engine option names from the UntitledCharts Next RUSH configuration.
// Settings not present on an older engine are ignored by its runtime.
export const livePreservedOptions=['#NOTE_SPEED','#SIMLINE','#HIDDEN','Note Margin','Late/Fast/Flick'] as const
export const liveForcedOptions:Record<string,number>={
 '#STAGE':1,'#STAGE_ASPECTRATIO_LOCK':1,'#STAGE_ALPHA':1,'#LANE_ALPHA':1,'Slide Alpha':1,'Guide Alpha':.6,
 '#MIRROR':0,'Slide Quality':1,'Guide Quality':1,
 'Skill Effect':0,'Fever Effect':2,'Forced Fever Chance':0,'AP Effect':1,
 '#NOTE_EFFECT':1,'#NOTE_EFFECT_SIZE':1,'#MARKER_ANIMATION':1,'#CONNECTOR_ANIMATION':1,
 '#LANE_EFFECT':1,'#SLOT_EFFECT':1,'#SLOT_EFFECT_SIZE':1,'Effect Animation Speed':1,
 'Custom Combo':1,'Custom Score Indicator':0,'Custom Judgment':1,'Auto Judgment Display':0,
 'Custom Damage Effect':1,'Custom Life Bar':1,'Custom Score Bar':1,'Custom Tag':0,'UI Intro Effect':1,'Hide UI':0,
 'Background Auto Correction':0,'#EFFECT':0,'#EFFECT_AUTO':0,'Prevent Empty Lane Effect Overwrite':0,'#HAPTIC':0,'Vibration Mode':0,
 '#STAGE_COVER_VERTICAL':0,'#STAGE_COVER_ALPHA':1,'Stage Cover Mode':1,'Stage Cover Note Speed Compensation':1,
 'Alternative Approach Curve':0,'Disable Timescale':0,'Disable Fake Notes':0,'Skill Mode':0,'Score Mode':1,
 'Edge Touch Correction':1,'Preview Display Mode':0,'Show Hitboxes':0,'Test Aspect Ratio':0,'Allow Debug Options in Play Mode':0,
}
export const liveTapIndicators={enabled:true,skin:'sonolus',size:1.3,opacity:.9,color:'#ffffff',outline:'#000000',motion:'recorded',trail:0,trailStyle:'even',release:'none'} as const

// Provider-listed skin pairs. Preserve an allowed selected skin; otherwise use v3 01 EN.
const skins={
 'NR-V3-S1-EN':['792265bf0ac9862d9134ed7fa15e4867ed9d54ce','47070c37c0850f3473ac34f5638870e62742ec7e'],
 'NR-V3-S1-JP':['f2a2e883815af273b55147744208a10956f99447','8f6a02deda0fbeff52faa95ddbf43bc8b2e1ac09'],
 'NR-V3-S2-EN':['f2a2e883815af273b55147744208a10956f99447','863c56a05875b89795289e93d83e54cb1a4fd34b'],
 'NR-V3-S2-JP':['f2a2e883815af273b55147744208a10956f99447','ab5630bcf952b90fdb55735784382827ba0e1f61'],
} as const
const cdn='https://cdn.untitledcharts.com/resources/official/'
const repository='https://untitledcharts.com/sonolus/repository/'
const v3BackgroundData='e828a817166aa4c81edfbfe8f8b38ad3fbb2e567'
const v3BackgroundConfiguration='8fe90c912d7fd00faa990029ff654846456aa6cd'
export function hasLiveV3Background(files:ReplayFiles){return !!(files.backgroundData?.endsWith('/'+v3BackgroundData)&&files.backgroundImage)}
export function selectLiveReplayFiles(files:ReplayFiles):ReplayFiles{
 // Other engines can have different resource formats; never swap incompatible atlases.
 if(!files.assetProfile?.startsWith('unch-'))return files
 const selected=(Object.keys(skins) as (keyof typeof skins)[]).find(name=>files.skinTexture?.includes('/'+name+'/')||files.skinTexture?.endsWith('/'+skins[name][1])||files.skinData?.includes('/'+name+'/'))??'NR-V3-S1-EN'
 const [data,texture]=skins[selected],prefix=cdn+'skin/'+selected+'/'
 const compatibleBackground=hasLiveV3Background(files)
 // Configured PJSK V3 images are generated individually for each chart. Never use
 // another song's jacket/background. If none exists, use a plain background.
 return {...files,assetProfile:'unch-v3',skinData:prefix+data,skinTexture:prefix+texture,
  particleData:cdn+'particle/d8c3db6f-5be1-42cf-b719-b3c6ee67a6e8/cc8e4a52496ae037204c4f88bde043e6c33fefa9',
  particleTexture:cdn+'particle/d8c3db6f-5be1-42cf-b719-b3c6ee67a6e8/d7ff6d8f4e1d585c554e6efb53cd8dfcdf0609be',
  effectData:cdn+'effect/coconut-next-sekai-1/0928bcd93ea477dd21d88de8208b35fc24d75222',
  effectAudio:cdn+'effect/coconut-next-sekai-1/ac1af2f312c0ab3c82ca999c6333a3d515452700',
  backgroundImage:compatibleBackground?files.backgroundImage:undefined,
  backgroundData:compatibleBackground?repository+v3BackgroundData:undefined,
  backgroundConfiguration:compatibleBackground?repository+v3BackgroundConfiguration:undefined}
}
