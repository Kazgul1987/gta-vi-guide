package de.leonida.completionguide;

import android.accounts.Account;
import android.accounts.AccountManager;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.ClearTokenRequest;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.AccountPicker;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.Scope;
import java.util.Collections;

public class MainActivity extends BridgeActivity {
    private static final String SCOPE = "https://www.googleapis.com/auth/drive.appdata";
    private PluginCall pending;
    private String selectedAccount, sessionAccount, lastToken;
    private ActivityResultLauncher<Intent> picker;
    private ActivityResultLauncher<IntentSenderRequest> authorization;

    @Override public void onCreate(Bundle state) {
        registerPlugin(LeonidaDrivePlugin.class);
        super.onCreate(state);
        picker = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
            if (pending == null) return;
            Intent data = result.getData();
            if (result.getResultCode() != Activity.RESULT_OK || data == null) { finishEmpty(); return; }
            String name = data.getStringExtra(AccountManager.KEY_ACCOUNT_NAME);
            String type = data.getStringExtra(AccountManager.KEY_ACCOUNT_TYPE);
            if (name == null || name.isEmpty() || !"com.google".equals(type)) { fail("Kein Google-Konto ausgewählt."); return; }
            String bound = prefs().getString("account", "");
            if (!bound.isEmpty() && !bound.equals(name)) {
                fail("Dieser lokale Spielstand ist bereits an ein anderes Google-Konto gebunden. Vor Kontowechsel Backup exportieren und App-Daten gezielt zurücksetzen.");
                return;
            }
            selectedAccount = name;
            new AlertDialog.Builder(this).setTitle("Spielstand abgleichen")
                .setMessage("Konto: " + name + "\n\nNur fortfahren, wenn dies dasselbe Google-Konto wie in deiner Windows-App ist. Lokale und Cloud-Daten werden anschließend zusammengeführt.")
                .setPositiveButton("Verbinden", (dialog, which) -> authorize(true))
                .setNegativeButton("Abbrechen", (dialog, which) -> finishEmpty())
                .setOnCancelListener(dialog -> finishEmpty()).show();
        });
        authorization = registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), result -> {
            if (pending == null) return;
            if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) { finishEmpty(); return; }
            try { accept(Identity.getAuthorizationClient(this).getAuthorizationResultFromIntent(result.getData())); }
            catch (ApiException e) { fail("Google-Autorisierung: Status " + e.getStatusCode()); }
            catch (Exception e) { fail("Google-Autorisierung konnte nicht abgeschlossen werden."); }
        });
    }

    private SharedPreferences prefs() { return getSharedPreferences("leonida_drive_binding", MODE_PRIVATE); }
    private void fail(String message) { PluginCall c = pending; pending = null; selectedAccount = null; if (c != null) c.reject(message); }
    private void finishEmpty() { PluginCall c = pending; pending = null; selectedAccount = null; if (c != null) c.resolve(new JSObject()); }
    private String message(Exception e) { return e instanceof ApiException ? "Google-Autorisierung: Status " + ((ApiException)e).getStatusCode() : "Google-Autorisierung nicht verfügbar. Play-Dienste und OAuth-Konfiguration prüfen."; }

    public void connect(PluginCall call) {
        if (pending != null) { call.reject("Anmeldung läuft bereits."); return; }
        pending = call;
        try {
            Intent intent = AccountPicker.newChooseAccountIntent(new AccountPicker.AccountChooserOptions.Builder()
                .setAllowableAccountsTypes(Collections.singletonList("com.google")).setAlwaysShowAccountPicker(true).build());
            picker.launch(intent);
        } catch (Exception e) { fail("Google-Kontoauswahl nicht verfügbar."); }
    }

    public void renew(PluginCall call, boolean force) {
        if (pending != null || sessionAccount == null) { call.resolve(new JSObject()); return; }
        pending = call; selectedAccount = sessionAccount;
        if (force && lastToken != null) {
            String old = lastToken; lastToken = null;
            Identity.getAuthorizationClient(this).clearToken(ClearTokenRequest.builder().setToken(old).build())
                .addOnSuccessListener(this, unused -> authorize(false))
                .addOnFailureListener(this, e -> fail(message(e)));
        } else authorize(false);
    }

    private void authorize(boolean interactive) {
        if (pending == null || selectedAccount == null) return;
        try {
            AuthorizationRequest request = AuthorizationRequest.builder()
                .setAccount(new Account(selectedAccount, "com.google"))
                .setRequestedScopes(Collections.singletonList(new Scope(SCOPE))).build();
            Identity.getAuthorizationClient(this).authorize(request)
                .addOnSuccessListener(this, result -> {
                    if (pending == null) return;
                    if (result.hasResolution()) {
                        if (!interactive) { sessionAccount = null; finishEmpty(); return; }
                        try { authorization.launch(new IntentSenderRequest.Builder(result.getPendingIntent().getIntentSender()).build()); }
                        catch (Exception e) { fail("Google-Freigabedialog konnte nicht geöffnet werden."); }
                    } else accept(result);
                }).addOnFailureListener(this, e -> fail(message(e)));
        } catch (Exception e) { fail(message(e)); }
    }

    private void accept(AuthorizationResult result) {
        if (pending == null) return;
        String token = result.getAccessToken();
        if (token == null || token.isEmpty() || result.getGrantedScopes() == null || !result.getGrantedScopes().contains(SCOPE)) {
            fail("Drive-Appdaten-Berechtigung fehlt."); return;
        }
        sessionAccount = selectedAccount; lastToken = token;
        // Only the account binding is persisted. Access tokens remain in memory.
        prefs().edit().putString("account", sessionAccount).apply();
        JSObject value = new JSObject();
        value.put("accessToken", token);
        value.put("expires", System.currentTimeMillis() + 5 * 60 * 1000L);
        value.put("email", sessionAccount);
        JSObject reply = new JSObject(); reply.put("value", value);
        PluginCall c = pending; pending = null; selectedAccount = null; c.resolve(reply);
    }

    public void disconnect(PluginCall call) {
        if (pending != null) { call.reject("Anmeldung läuft bereits."); return; }
        // Disconnect locally; never revoke access for the shared project on other devices.
        sessionAccount = null; selectedAccount = null; lastToken = null;
        JSObject reply = new JSObject(); reply.put("value", true); call.resolve(reply);
    }
}
