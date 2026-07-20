const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = function withCustomAlarmSound(config) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      const resRawPath = path.join(projectRoot, 'android', 'app', 'src', 'main', 'res', 'raw');
      
      if (!fs.existsSync(resRawPath)) {
        fs.mkdirSync(resRawPath, { recursive: true });
      }
      
      // Copy the custom alarm.mp3 to alarm_default.mp3 in the res/raw directory
      fs.copyFileSync(
        path.join(projectRoot, 'assets', 'alarm.mp3'),
        path.join(resRawPath, 'alarm_default.mp3')
      );
      
      return config;
    },
  ]);
};
