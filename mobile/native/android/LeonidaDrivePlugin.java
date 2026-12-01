package de.leonida.completionguide;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "LeonidaDrive")
public class LeonidaDrivePlugin extends Plugin {
    @PluginMethod public void login(PluginCall call) {
        MainActivity activity = (MainActivity)getActivity();
        activity.runOnUiThread(() -> activity.connect(call));
    }
    @PluginMethod public void token(PluginCall call) {
        MainActivity activity = (MainActivity)getActivity();
        activity.runOnUiThread(() -> activity.renew(call, Boolean.TRUE.equals(call.getBoolean("force", false))));
    }
    @PluginMethod public void logout(PluginCall call) {
        MainActivity activity = (MainActivity)getActivity();
        activity.runOnUiThread(() -> activity.disconnect(call));
    }
}
