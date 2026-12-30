/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";
import fs from "fs";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
// WebGL (Three.js) rendering: "angle" works on machines with and without a GPU.
Config.setChromiumOpenGlRenderer("angle");

// Optional: use a Chrome/Chromium already installed on this machine instead of
// letting Remotion download its own (set REMOTION_CHROME=/path/to/chrome).
// The cloud container used to create this project had one at the path below.
const CLOUD_CHROME =
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chrome = process.env.REMOTION_CHROME ?? (fs.existsSync(CLOUD_CHROME) ? CLOUD_CHROME : null);
if (chrome) {
  Config.setBrowserExecutable(chrome);
}
