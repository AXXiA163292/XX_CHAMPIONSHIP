#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cat DiscordSocialSdk-Android.zip.part00 DiscordSocialSdk-Android.zip.part01 DiscordSocialSdk-Android.zip.part02 > DiscordSocialSdk-Android.zip
unzip -tq DiscordSocialSdk-Android.zip
