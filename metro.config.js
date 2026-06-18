const { getDefaultConfig: setup } = require("expo/metro-config");
const { withNativeWind: wrapper } = require("nativewind/metro");

const config = setup(__dirname);

module.exports = wrapper(config, { input: "./global.css" });
