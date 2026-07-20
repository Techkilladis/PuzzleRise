const { withMainActivity, withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withCustomMainActivity(config) {
  // 1. Add wake screen flags to AndroidManifest
  config = withAndroidManifest(config, (config) => {
    const androidManifest = config.modResults;
    const mainApplication = androidManifest.manifest.application[0];
    const mainActivity = mainApplication.activity.find(
      (activity) => activity.$['android:name'] === '.MainActivity'
    );

    if (mainActivity) {
      mainActivity.$['android:showWhenLocked'] = 'true';
      mainActivity.$['android:turnScreenOn'] = 'true';
    }

    return config;
  });

  // 2. Add volume button intercept to MainActivity.kt
  config = withMainActivity(config, (config) => {
    let mainActivity = config.modResults.contents;

    if (!mainActivity.includes('import android.view.KeyEvent')) {
      mainActivity = mainActivity.replace(
        'import android.os.Bundle',
        'import android.os.Bundle\nimport android.view.KeyEvent\nimport com.facebook.react.modules.core.DeviceEventManagerModule'
      );
    }

    const onKeyDownSnippet = `
  override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
    if (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) {
      val reactInstanceManager = reactNativeHost.reactInstanceManager
      if (reactInstanceManager != null && reactInstanceManager.currentReactContext != null) {
        reactInstanceManager.currentReactContext
          ?.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          ?.emit("VolumeButtonPressed", keyCode == KeyEvent.KEYCODE_VOLUME_UP)
      }
      return true // Consume event to prevent default volume change
    }
    return super.onKeyDown(keyCode, event)
  }
`;

    if (!mainActivity.includes('override fun onKeyDown')) {
      mainActivity = mainActivity.replace(
        'class MainActivity : ReactActivity() {',
        'class MainActivity : ReactActivity() {' + onKeyDownSnippet
      );
    }

    config.modResults.contents = mainActivity;
    return config;
  });

  return config;
};
