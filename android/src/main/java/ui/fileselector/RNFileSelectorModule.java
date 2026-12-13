
package ui.fileselector;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.appcompat.app.AppCompatActivity;
import android.util.Log;
import android.webkit.MimeTypeMap;
import android.widget.Toast;

import com.facebook.react.bridge.ActivityEventListener;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Callback;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableMap;
import com.nbsp.materialfilepicker.MaterialFilePicker;
import com.nbsp.materialfilepicker.ui.FilePickerActivity;

import java.io.File;
import java.io.FileInputStream;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.regex.Pattern;

public class RNFileSelectorModule extends ReactContextBaseJavaModule {

  public static final int PERMISSIONS_REQUEST_CODE = 0;
  public static final int FILE_PICKER_REQUEST_CODE = 1;

  private Callback onDone;
  private Callback onCancel;

  public RNFileSelectorModule(ReactApplicationContext reactContext) {
    super(reactContext);

    getReactApplicationContext().addActivityEventListener(new ActivityEventListener());
  }

  @Override
  public String getName() {
    return "RNFileSelector";
  }

  @ReactMethod
  public void Show(final ReadableMap props, final Callback onDone, final Callback onCancel) {
    if (getCurrentActivity() == null) {
      if (onCancel != null) {
        onCancel.invoke();
      }
      return;
    }
    boolean openFilePicker = checkPermissionsAndOpenFilePicker();
    if (openFilePicker) {
      openFilePicker(props, onDone, onCancel);
    }
  }

  /**
   * Inspects a file natively on Android and resolves metadata including MIME type and SHA-256.
   */
  @ReactMethod
  public void getFileDetails(final String filePath, final Promise promise) {
    if (filePath == null || filePath.trim().isEmpty()) {
      promise.reject("INVALID_PATH", "File path cannot be empty");
      return;
    }

    try {
      File file = new File(filePath);
      if (!file.exists()) {
        promise.reject("FILE_NOT_FOUND", "File does not exist at path: " + filePath);
        return;
      }

      String name = file.getName();
      String extension = "";
      int dotIndex = name.lastIndexOf('.');
      if (dotIndex > 0 && dotIndex < name.length() - 1) {
        extension = name.substring(dotIndex + 1).toLowerCase(Locale.ROOT);
      }

      String mimeType = "application/octet-stream";
      if (!extension.isEmpty()) {
        String detected = MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension);
        if (detected != null) {
          mimeType = detected;
        }
      }

      WritableMap result = Arguments.createMap();
      result.putString("name", name);
      result.putString("path", file.getAbsolutePath());
      result.putDouble("size", (double) file.length());
      result.putDouble("lastModified", (double) file.lastModified());
      result.putBoolean("isDirectory", file.isDirectory());
      result.putBoolean("isHidden", file.isHidden());
      result.putBoolean("canRead", file.canRead());
      result.putBoolean("canWrite", file.canWrite());
      result.putString("extension", extension);
      result.putString("mimeType", file.isDirectory() ? "inode/directory" : mimeType);

      // Compute SHA-256 natively for regular files up to 25 MB.
      final long maxHashBytes = 25L * 1024L * 1024L;
      if (file.isFile() && file.canRead() && file.length() <= maxHashBytes) {
        result.putString("sha256", computeSha256(file));
      } else {
        result.putNull("sha256");
      }

      promise.resolve(result);
    } catch (Exception e) {
      promise.reject("FILE_INSPECT_ERROR", e.getMessage(), e);
    }
  }

  private String computeSha256(File file) throws Exception {
    MessageDigest digest = MessageDigest.getInstance("SHA-256");
    byte[] buffer = new byte[8192];
    try (FileInputStream fis = new FileInputStream(file)) {
      int bytesRead;
      while ((bytesRead = fis.read(buffer)) != -1) {
        digest.update(buffer, 0, bytesRead);
      }
    }
    byte[] hashBytes = digest.digest();
    StringBuilder hex = new StringBuilder(hashBytes.length * 2);
    for (byte b : hashBytes) {
      hex.append(String.format(Locale.ROOT, "%02x", b));
    }
    return hex.toString();
  }


  private boolean checkPermissionsAndOpenFilePicker() {
    String permission = Manifest.permission.READ_EXTERNAL_STORAGE;

    if (ContextCompat.checkSelfPermission(getCurrentActivity(), permission) != PackageManager.PERMISSION_GRANTED) {
      if (ActivityCompat.shouldShowRequestPermissionRationale(getCurrentActivity(), permission)) {
        showError();
        return false;
      } else {
        ActivityCompat.requestPermissions(getCurrentActivity(), new String[]{permission}, PERMISSIONS_REQUEST_CODE);
        return true;
      }
    }

    return true;
  }

  private void showError() {
    Toast.makeText(getCurrentActivity(), "Allow external storage reading", Toast.LENGTH_SHORT).show();
  }


  private void openFilePicker(final ReadableMap props, final Callback onDone, final Callback onCancel) {
    MaterialFilePicker picker = new MaterialFilePicker();
    picker = picker.withActivity(getCurrentActivity());
    picker = picker.withRequestCode(1);

    String filter = props.getString("filter");
    boolean filterDirectories = props.getBoolean("filterDirectories");
    String path = props.getString("path");
    boolean hiddenFiles = props.getBoolean("hiddenFiles");
    boolean closeMenu = props.getBoolean("closeMenu");
    String title = props.getString("title");

    if (filter.length() > 0) {
      picker = picker.withFilter(Pattern.compile(filter));
    }

    picker = picker.withFilterDirectories(filterDirectories);

    if (path.length() > 0) {
      picker = picker.withRootPath(path);
    }

    picker = picker.withHiddenFiles(hiddenFiles);
    picker = picker.withCloseMenu(closeMenu);

    picker = picker.withTitle(title);

    this.onDone = onDone;
    this.onCancel = onCancel;

    picker.start();
  }

  private class ActivityEventListener implements com.facebook.react.bridge.ActivityEventListener {

    @Override
    public void onActivityResult(Activity activity, int requestCode, int resultCode, Intent data) {

      if (requestCode == 1 && resultCode == AppCompatActivity.RESULT_OK) {
        String filePath = data.getStringExtra(FilePickerActivity.RESULT_FILE_PATH);

        if (onDone != null) {
          onDone.invoke(filePath);
        }

        onDone = null;
        onCancel = null;
      } else if (requestCode == 1 && resultCode == AppCompatActivity.RESULT_CANCELED) {
        if (onCancel != null) {
          onCancel.invoke();
        }

        onDone = null;
        onCancel = null;
      }
    }

    @Override
    public void onNewIntent(Intent intent) {

    }
  }
}